import { dispatchMailbox, mailboxEnabled, routeMail } from './mailbox-storage.js'
import { parseMail, normalizeAddress } from './mail-mime.js'
import { allowed, day, hash, intakeOnly, mailConfig, quota, randomHex, reject, replyTag, seal, unseal } from './mail-common.js'

async function receive(message, env, config) {
  if (normalizeAddress(message.to) !== config.address) reject()
  const { address, subject, body, messageId } = await parseMail(message)
  if (!allowed(config, address)) reject()
  const db = env.SUPPORT_DB
  const sender = await hash(env, 'address', address)
  const digest = await hash(env, 'receipt', [sender, messageId])
  if (await db.prepare('SELECT 1 FROM support_mail_receipts WHERE digest = ?').bind(digest).first()) return
  const now = Date.now()
  const receipt = db.prepare('INSERT INTO support_mail_receipts (digest,expires_at) VALUES (?,?)')
    .bind(digest, now + 7 * day)
  if (!await quota(db, 'in:' + sender, 20, 3600000, now) ||
      !await quota(db, 'all-inbound', 200, 3600000, now)) reject(429)
  // A valid sender alone never identifies a case. Ambiguous, stale or forged
  // reply markers must not create a new conversation or reopen a closed one.
  const markers = [...subject.matchAll(/\[N-([a-f0-9]{32})\]/g)]
  if (/\[N-/i.test(subject)) {
    if (config.intakeOnly) reject()
    if (markers.length !== 1 || subject.match(/\[N-/gi).length !== 1) reject()
    const tag = await hash(env, 'tag', markers[0][1])
    const stop = /^STOP$/i.test(body.trim())
    const operation = stop
      ? db.prepare('DELETE FROM support_mail_contacts WHERE reply_hash = ? AND address_hash = ? RETURNING id')
        .bind(tag, sender)
      : db.prepare(`INSERT INTO support_messages (id,case_id,author,role,body,created_at)
        SELECT ?,c.id,'Email','customer',?,? FROM support_mail_contacts a
        JOIN support_cases c ON a.case_id = c.id
        WHERE a.reply_hash = ? AND a.address_hash = ? AND a.verified_at IS NOT NULL
        AND c.status = 'open' AND c.deletion_approved_at IS NULL RETURNING id`)
        .bind(crypto.randomUUID(), body, now, tag, sender)
    const writes = [receipt]
    if (stop) {
      // Retain a keyed proof of this address + reference only. STOP still removes
      // the address, delivery jobs and ability to reply to the case.
      writes.push(db.prepare(`UPDATE support_cases SET guest_deletion_key = ?
        WHERE owner_id = 'mail:' || id AND deletion_approved_at IS NULL AND id IN
          (SELECT case_id FROM support_mail_contacts WHERE reply_hash = ? AND address_hash = ?
           AND verified_at IS NOT NULL)`)
        .bind(await hash(env, 'guest-deletion', [tag, sender]), tag, sender))
    }
    const result = (await db.batch([...writes, operation])).at(-1)
    if (!result.results.length) reject()
    return
  }
  if (subject.length > 120) reject(413)
  if (!await quota(db, 'send:' + sender, 4, 3600000, now) ||
      !await quota(db, 'all-intakes', 50, 3600000, now)) reject(429)
  const id = crypto.randomUUID()
  const job = crypto.randomUUID()
  const token = randomHex()
  const lang = /[가-힣]/.test(subject + body) ? 'ko' : 'en'
  const payload = await seal(env, 'intake:' + id, { address, subject, body, lang })
  const statements = [receipt,
    db.prepare('INSERT INTO support_mail_intake (id,payload,token_hash,expires_at) VALUES (?,?,?,?)')
      .bind(id, payload, await hash(env, 'intake', token), now + day),
  ]
  // Intake-only tests never create a send job, even if sending is later enabled.
  if (!config.intakeOnly) statements.push(
    db.prepare(`INSERT INTO support_mail_outbox (id,intake_id,kind,challenge,created_at,due_at)
      VALUES (?,?,'confirm',?,?,?)`)
      .bind(job, id, await seal(env, 'confirm:' + job, token), now, now),
  )
  await db.batch(statements)
}

async function email(message, env) {
  const config = intakeOnly(env) && /^[0-9a-f]{64}$/.test(env.SUPPORT_MAIL_SECRET || '')
    ? { address: env.SUPPORT_MAIL_ADDRESS, intakeOnly: true }
    : mailConfig(env)
  if (!config) return message.setReject('Support email is unavailable. Please use the website.')
  try {
    if (mailboxEnabled(env)) return await routeMail(message, env, config, receive)
    await receive(message, env, config)
  } catch (error) {
    if (error.message?.includes('UNIQUE constraint failed: support_mail_receipts.digest')) return
    if (!(error instanceof Response)) throw new Error('Support email storage unavailable')
    return message.setReject(error.status === 413
      ? 'Email too large. Use plain text up to 5000 characters or the support site.'
      : 'Cannot accept this message. Send authenticated plain text without attachments or use the support site.')
  }
}

async function compose(env, config, job) {
  let to, subject, text
  if (job.kind === 'confirm') {
    const { address, lang, action, suffix } = await unseal(env, 'intake:' + job.intake_id, job.payload)
    to = address
    const token = await unseal(env, 'confirm:' + job.id, job.challenge)
    const ko = lang === 'ko'
    const base = config.origin + (ko ? '/ko' : '') + '/support/'
    if (action === 'request' || action === 'cancel') {
      const cancel = action === 'cancel'
      subject = ko
        ? (cancel ? 'Nestarc 삭제 요청 취소 확인' : 'Nestarc 문의 삭제 요청 확인')
        : (cancel ? 'Cancel a Nestarc deletion request' : 'Confirm a Nestarc deletion request')
      text = ko
        ? '직접 신청한 경우에만 15분 안에 아래 링크를 열고 버튼을 눌러 주세요. 요청하지 않았다면 무시하세요. 링크를 공유하지 마세요.'
        : 'If you asked for this, open the link within 15 minutes and confirm on the site. Otherwise ignore this email. Do not share the link.'
      text += (ko ? '\n문의 번호 끝 8자리 ' : '\nReference ending in ') + suffix
      text += '\n\n' + base + '#delete-' + action + '=' + token
    } else {
      const tag = await replyTag(env, job.intake_id)
      subject = (ko ? 'Nestarc 이메일 문의 확인' : 'Confirm your Nestarc inquiry') + ' [N-' + tag + ']'
      text = ko
        ? '직접 보낸 문의만 24시간 안에 확인해 주세요. 확인 후 이메일로 답변을 받습니다. 요청하지 않았다면 무시하세요.'
        : 'Confirm within 24 hours to submit your inquiry and receive email replies. If you did not contact Nestarc, ignore this email.'
      text += '\n\n' + base + '#mail=' + token + (ko
        ? '\n\nGitHub에 연결하지 않은 문의는 고객 지원에서 제목의 [N-…] 번호로 삭제 요청과 취소가 가능합니다. 이 메일을 보관하세요.'
        : '\n\nKeep the [N-…] reference in the subject. For an unlinked case, use it on the support page to request or cancel deletion.')
    }
  } else {
    to = await unseal(env, 'address:' + job.contact_id, job.address)
    const ko = job.lang === 'ko'
    if (job.kind === 'code') {
      const code = await unseal(env, 'code:' + job.id, job.challenge)
      subject = ko ? 'Nestarc 이메일 인증 코드' : 'Nestarc email verification'
      text = ko ? '인증 코드 ' + code + '\n신청 후 10분 이내에 사이트에 입력하세요. 직접 요청하지 않았다면 이 메일을 무시하세요.'
        : 'Verification code ' + code + '\nEnter it on the site within 10 minutes of your request. If you did not request it, ignore this message.'
    } else {
      if (!job.body || /\b(?:oc1|ocs|ocr|txn|pdl_live|pdl_sdbx)_[\w-]{8,}|-----BEGIN [A-Z ]*PRIVATE KEY-----/.test(job.body)) return null
      const tag = await replyTag(env, job.contact_id)
      subject = (ko ? 'Nestarc 고객 지원 답변' : 'Nestarc Support reply') + ' [N-' + tag + ']'
      text = job.body + (ko
        ? '\n\n— Nestarc\n같은 제목으로 회신해 주세요. 첨부파일과 민감한 정보는 보내지 마세요. 이 문의의 이메일을 중단하려면 STOP만 회신하세요.'
        : '\n\n— Nestarc\nKeep the subject when replying. Omit attachments and sensitive information. Reply with just STOP to stop email for this case.')
      if (job.guest) text += ko
        ? '\n삭제 요청 또는 취소는 제목의 [N-…] 번호로 고객 지원 페이지에서 진행하세요.\n' + config.origin + '/ko/support/'
        : '\nUse the [N-…] reference to request or cancel deletion on the support page.\n' + config.origin + '/support/'
    }
  }
  if (!allowed(config, to)) return null
  return { from: { name: 'Nestarc', email: config.address }, to, replyTo: config.address,
    subject, text, headers: { 'Auto-Submitted': 'auto-generated' } }
}

const liveJob = `SELECT o.*, a.address, a.lang, i.payload, m.body, c.owner_id = 'mail:' || c.id AS guest
  FROM support_mail_outbox o
  LEFT JOIN support_mail_contacts a ON a.id = o.contact_id
  LEFT JOIN support_cases c ON c.id = a.case_id
  LEFT JOIN support_messages m ON m.id = o.message_id AND m.case_id = c.id AND m.role = 'admin'
  LEFT JOIN support_mail_intake i ON i.id = o.intake_id
  WHERE o.id = ? AND o.status = 'sending' AND (
    (o.kind = 'confirm' AND i.expires_at > ?) OR
    (c.deletion_approved_at IS NULL AND c.id IS NOT NULL AND (
      (o.kind = 'code' AND a.verified_at IS NULL AND a.expires_at > ?) OR
      (o.kind = 'reply' AND a.verified_at IS NOT NULL AND m.id IS NOT NULL))))`

async function dispatch(env, config, id) {
  const db = env.SUPPORT_DB
  const now = Date.now()
  const claimed = await db.prepare(`UPDATE support_mail_outbox SET status = 'sending', attempts = attempts + 1,
    due_at = ? WHERE id = ? AND status = 'queued' AND due_at <= ? RETURNING attempts`)
    .bind(now + 600000, id, now).first()
  if (!claimed) return
  const finish = (state, due = now) => db.prepare(`UPDATE support_mail_outbox SET status = ?, due_at = ?,
    challenge = CASE WHEN ? = 'queued' THEN challenge END WHERE id = ? AND status = 'sending'`)
    .bind(state, due, state, id).run()
  const lookup = () => db.prepare(liveJob).bind(id, Date.now(), Date.now()).first()
  const job = await lookup()
  if (!job) return finish('failed')
  const payload = await compose(env, config, job)
  if (!payload) return finish('failed')
  // Staging has exactly one approved recipient and an absolute lifetime cap.
  if (config.only && !await quota(db, 'test-send', 5, 8_000_000_000_000_000, now)) return finish('failed')
  if (!await lookup()) return finish('failed')
  return deliver(env, payload, claimed, finish, now)
}

async function deliver(env, payload, claimed, finish, now) {
  let result
  try {
    result = await env.SUPPORT_EMAIL.send(payload)
  } catch (error) {
    const retry = ['E_RATE_LIMIT_EXCEEDED', 'E_EMAIL_SENDING_NOT_READY'].includes(error?.code)
    if (retry && claimed.attempts < 4) return finish('queued', now + 60000 * 2 ** (claimed.attempts - 1))
    // A timeout may have occurred after acceptance. Never blindly resend.
    return finish(/^E_[A-Z_]+$/.test(error?.code || '') ? 'failed' : 'uncertain')
  }
  return finish(result?.messageId ? 'sent' : 'uncertain')
}

async function scheduled(_event, env) {
  const config = mailConfig(env)
  if (!intakeOnly(env) && (!config || !env.SUPPORT_EMAIL?.send)) throw new Error('Support email configuration unavailable')
  const db = env.SUPPORT_DB
  const now = Date.now()
  await db.batch([
    ...['intake', 'contacts', 'receipts', 'limits'].map(name =>
      db.prepare(`DELETE FROM support_mail_${name} WHERE rowid IN
        (SELECT rowid FROM support_mail_${name} WHERE expires_at <= ? ORDER BY expires_at LIMIT 50)`).bind(now)),
    db.prepare(`UPDATE support_mail_outbox SET status = 'uncertain', challenge = NULL
      WHERE status = 'sending' AND due_at <= ?`).bind(now),
  ])
  if (intakeOnly(env)) return
  const { results } = await db.prepare(`SELECT id FROM support_mail_outbox WHERE status = 'queued'
    AND due_at <= ? ORDER BY due_at, rowid LIMIT 10`).bind(now).all()
  for (const { id } of results) await dispatch(env, config, id)
  if (mailboxEnabled(env)) await dispatchMailbox(env, config, deliver)
}

export default { email, scheduled }
