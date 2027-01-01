// The client supplies an opaque UUID per draft. Scope it by account, and
// compare normalized inputs so a changed retry is never silently accepted.
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
const encoder = new TextEncoder()

async function digest(value) {
  const bytes = value instanceof Uint8Array ? value : encoder.encode(JSON.stringify(value))
  return btoa(String.fromCharCode(...new Uint8Array(await crypto.subtle.digest('SHA-256', bytes))))
}

export async function submissionKey(form, user, target, body, sendEmail, file) {
  const ids = form.getAll('requestId')
  if (!ids.length) return null
  if (ids.length !== 1 || typeof ids[0] !== 'string' || !uuid.test(ids[0])) throw new Response(null, { status: 400 })
  const key = await digest([user.id, ids[0].toLowerCase()])
  const attachment = file && [file.name, await digest(file.bytes)]
  const fingerprint = await digest([key, user.admin === true, target, body, sendEmail, attachment])
  return { key, fingerprint }
}

export async function previousSubmission(db, submission) {
  if (!submission) return null
  const row = await db.prepare(`SELECT case_id, submission_digest FROM support_messages
    WHERE submission_key = ?`).bind(submission.key).first()
  if (!row) return null
  if (row.submission_digest !== submission.fingerprint) throw new Response(null, { status: 409 })
  return Response.json({ id: row.case_id })
}

// The database cancels a reservation or commits it, never both. On an
// ambiguous D1 response, leave the reservation for retention if D1 is down.
export async function abandonUpload(db, bucket, key, caseId, messageId) {
  const { results } = await db.prepare(`DELETE FROM support_file_uploads
    WHERE message_id = ? AND case_id = ? RETURNING message_id`).bind(messageId, caseId).all()
  if (!results.length) return
  try {
    await bucket.delete(key)
    await db.prepare('DELETE FROM support_file_deletions WHERE message_id = ? AND case_id = ?')
      .bind(messageId, caseId).all()
  } catch {
    // The deletion trigger left a durable retry for the scheduled worker.
  }
}
