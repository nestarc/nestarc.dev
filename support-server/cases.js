import { supportProducts } from '../data/support-products.mjs'
import { intakeOnly, mailConfig } from './mail-common.js'
import { mailDetail, manageMail, queueReply, replyContact, reviewDelivery } from './mail-api.js'
import { deletion } from './retention.js'
import { abandonUpload, previousSubmission, submissionKey } from './submissions.js'

const fileLimit = 5 * 1024 * 1024;
const products = new Set([...supportProducts.keys(), "other"]);
const categories = new Set(["purchase", "technical", "license", "other"]);
const columns = `c.id, c.subject, c.product, c.category, c.status,
  c.created_at AS createdAt, c.updated_at AS updatedAt, c.author, c.last_role AS lastRole,
  c.deletion_requested_at AS deletionRequestedAt, c.deletion_approved_at AS deletionApprovedAt,
  c.latest_admin_seq > c.seen_admin_seq AS unread`;

const awaiting = "c.status = 'open' AND c.last_role = 'customer' AND c.deletion_approved_at IS NULL";
const pending = "c.deletion_requested_at IS NOT NULL AND c.deletion_approved_at IS NULL";
const unread = "c.latest_admin_seq > c.seen_admin_seq AND c.deletion_approved_at IS NULL";

function present(record, admin) {
  return { ...record, unread: !admin && !record.deletionApprovedAt && !!record.unread };
}

function audit(db, user, id, action, condition = "1", ...args) {
  return db.prepare(`INSERT INTO support_audit_events (case_id,actor_id,action,created_at)
    SELECT id, ?, ?, ? FROM support_cases WHERE id = ? AND (${condition})`)
    .bind(user.id, action, Date.now(), id, ...args);
}

function reject(status = 400) {
  throw new Response(null, { status });
}

function statusValue(status) {
  if (status !== "open" && status !== "closed") reject();
  return status;
}

function field(form, key, max) {
  const values = form.getAll(key);
  if (values.length !== 1 || typeof values[0] !== "string") reject();
  const value = values[0].trim();
  if (!value || value.length > max || value.includes("\0")) reject();
  return value;
}

async function actionBody(request) {
  if (!request.body) reject();
  if (Number(request.headers.get("content-length")) > 256) reject(413);
  const reader = request.body.getReader();
  const data = new Uint8Array(256);
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    if (size + value.length > data.length) {
      await reader.cancel();
      reject(413);
    }
    data.set(value, size);
    size += value.length;
  }
  return new Response(data.subarray(0, size));
}

async function parseForm(request) {
  const contentType = request.headers.get("content-type") || "";
  if (!/^multipart\/form-data\s*;/i.test(contentType) || !request.body) reject();
  const limit = fileLimit + 65536;
  if (Number(request.headers.get("content-length")) > limit) reject(413);
  // Bound chunked uploads too, before parsing multipart data.
  const reader = request.body.getReader();
  const parts = [];
  let length = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    length += value.byteLength;
    if (length > limit) {
      await reader.cancel();
      reject(413);
    }
    parts.push(value);
  }
  const form = await new Response(new Blob(parts), {
    headers: { "content-type": contentType },
  }).formData().catch(() => reject());
  for (const [key, value] of form) {
    if (typeof value !== "string" && key !== "file") reject();
  }
  return form;
}

async function attachment(form) {
  const files = form.getAll("file");
  if (!files.length) return null;
  const file = files[0];
  if (files.length !== 1 || typeof file === "string") reject();
  const { name, size } = file;
  if (!name && !size) return null; // Empty browser file input.
  if (size > fileLimit) reject(413);
  if (!size || name.length > 180 || /[\\/\x00-\x1f\x7f\u202a-\u202e\u2066-\u2069]/u.test(name)) reject();
  const ext = /^.+\.(png|jpe?g|txt|log)$/i.exec(name)?.[1].toLowerCase();
  if (!ext) reject();
  const bytes = new Uint8Array(await file.arrayBuffer());
  if (ext === "png") {
    const signature = [137, 80, 78, 71, 13, 10, 26, 10, 0, 0, 0, 13, 73, 72, 68, 82];
    if (bytes.length < 33 || !signature.every((v, i) => bytes[i] === v)) reject();
  } else if (ext === "jpg" || ext === "jpeg") {
    if (bytes.length < 6 || bytes[0] !== 255 || bytes[1] !== 216 || bytes[2] !== 255 ||
        bytes.at(-2) !== 255 || bytes.at(-1) !== 217) reject();
  } else {
    let text;
    try {
      text = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
    } catch {
      reject();
    }
    if (/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/.test(text)) reject();
  }
  return { name, size, bytes };
}

function fileKey(id, messageId) {
  return `support/${id}/${messageId}`;
}

async function download(bucket, row) {
  if (!row?.name) reject(404);
  const object = await bucket.get(fileKey(row.caseId, row.id));
  if (!object) reject(404);
  const filename = encodeURIComponent(row.name).replace(/['()*]/g, ch =>
    "%" + ch.charCodeAt(0).toString(16).toUpperCase());
  return new Response(object.body, {
    headers: {
      "Content-Type": "application/octet-stream",
      "Content-Length": String(row.size),
      "Content-Disposition": `attachment; filename="attachment.${row.name.split(".").pop()}"; filename*=UTF-8''${filename}`,
      "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy": "default-src 'none'; sandbox",
      "Cache-Control": "private, no-store",
    },
  });
}

export async function cases(request, env, user, path) {
  if (!user?.id) reject(401);
  const db = env.SUPPORT_DB;
  const bucket = env.SUPPORT_FILES;
  const admin = user.admin === true;
  const role = admin ? "admin" : "customer";
  const scope = admin ? "" : " AND c.owner_id = ?";
  const scoped = (sql, ...params) => db.prepare(sql).bind(...params, ...(admin ? [] : [user.id]));
  const get = request.method === "GET";
  const post = request.method === "POST";

  const email = mailConfig(env);
  const fields = email ? columns + ", c.channel" : columns;
  const emailQueue = "c.channel = 'email' AND c.status = 'open' AND c.deletion_approved_at IS NULL";
  const reviewQueue = status => `EXISTS (SELECT 1 FROM support_mail_contacts a
    JOIN support_mail_outbox o ON o.contact_id = a.id WHERE a.case_id = c.id
    AND o.kind = 'reply' AND o.status = '${status}' AND o.reviewed_at IS NULL)`;
  const mailFilters = email && admin
    ? { email: emailQueue, failed: reviewQueue('failed'), uncertain: reviewQueue('uncertain') } : {};
  const emailCount = Object.entries(mailFilters)
    .map(([name, where]) => `, count(*) FILTER (WHERE ${where}) AS ${name}`).join("");
  const intakeCount = admin && intakeOnly(env)
    ? ", (SELECT count(*) FROM support_mail_intake WHERE expires_at > unixepoch() * 1000) AS intake" : "";
  const counts = () => scoped(`SELECT count(*) FILTER (WHERE c.status = 'open') AS open,
    count(*) FILTER (WHERE ${admin ? awaiting : "0"}) AS awaiting,
    count(*) FILTER (WHERE ${admin ? "0" : unread}) AS unread,
    count(*) FILTER (WHERE ${pending}) AS deletion${emailCount}${intakeCount}
    FROM support_cases c WHERE 1${scope}`).first();
  if (get && path === "/counts") return Response.json(await counts());

  if (get && path === "/cases") {
    const query = new URL(request.url).searchParams;
    const status = statusValue(query.get("status") ?? "open");
    const filter = query.get("filter") || "all";
    const filters = admin ? { awaiting, deletion: pending, ...mailFilters } : { unread };
    if (filter !== "all" && !Object.hasOwn(filters, filter)) reject();
    const where = filter === "all" ? "c.status = ?" : filters[filter];
    const q = (query.get("q") ?? "").trim();
    const offset = query.get("offset") ?? "0";
    if (q.length > 120 || !/^\d+$/.test(offset) || !Number.isSafeInteger(Number(offset))) reject();
    const search = q ? ` AND (instr(lower(c.subject), lower(?)) OR instr(lower(c.author), lower(?))
      OR instr(lower(c.id), lower(?)))` : "";
    const { results } = await db.prepare(`SELECT ${fields} FROM support_cases c
      WHERE ${where}${scope}${search} ORDER BY c.updated_at DESC, c.id DESC LIMIT 26 OFFSET ?`)
      .bind(...(filter === "all" ? [status] : []), ...(admin ? [] : [user.id]), ...(q ? [q, q, q] : []), Number(offset)).all();
    return Response.json({ cases: results.slice(0, 25).map(row => present(row, admin)), more: results.length > 25, counts: await counts() });
  }

  const match = /^\/cases(?:\/([^/]+)(?:\/(replies|status|deletion|email|delivery|files\/([^/]+)))?)?$/.exec(path);
  if (!match) reject(404);
  const [, id, action, fileId] = match;
  // Email intake may also belong to a GitHub account. Only unlinked cases require email.
  const deliveryField = admin ? ", c.owner_id GLOB 'mail:*' AS emailOnly" : "";
  const ticket = () => scoped(`SELECT ${fields}${deliveryField} FROM support_cases c WHERE c.id = ?${scope}`, id).first();

  if (post && action === "deletion") return deletion(await actionBody(request), env, user, id);
  if (post && action === "email") return manageMail(request, env, user, id);
  if (post && action === "delivery") return reviewDelivery(request, env, user, id);

  if (get && fileId) {
    const row = await scoped(`SELECT m.id, m.case_id AS caseId, m.file_name AS name, m.file_size AS size
      FROM support_messages m JOIN support_cases c ON c.id = m.case_id
      WHERE c.id = ? AND m.id = ? AND c.deletion_approved_at IS NULL${scope}`, id, fileId).first();
    const response = await download(bucket, row);
    if (admin) await audit(db, user, id, "file_download").all();
    return response;
  }

  if (get && id && !action) {
    const record = await ticket();
    if (!record) reject(404);
    const delivery = email && admin && !record.deletionApprovedAt;
    const { results } = await scoped(`SELECT m.seq, m.id, m.body, m.author, m.role, m.created_at AS createdAt,
      m.file_name AS name, m.file_size AS size
      ${delivery ? ", o.status AS delivery, o.reviewed_at AS deliveryReviewedAt" : ""}
      FROM support_messages m
      ${delivery ? "LEFT JOIN support_mail_outbox o ON o.message_id = m.id" : ""}
      JOIN support_cases c ON c.id = m.case_id WHERE c.id = ?${scope} ORDER BY m.seq`, id).all();
    // A navigation, crawler or cross-site link must not acknowledge a private reply.
    if (!admin && record.unread && request.headers.get("X-Nestarc-Support") === "1") {
      const last = results.findLast(m => m.role === "admin");
      if (last) {
        await db.prepare(`UPDATE support_cases SET seen_admin_seq = max(seen_admin_seq, ?)
          WHERE id = ? AND owner_id = ?`).bind(last.seq, id, user.id).all();
        record.unread = false;
      }
    }
    const messages = results.map(({ name, size, seq: _seq, delivery, deliveryReviewedAt, ...message }) => ({
      ...message, ...(delivery && { delivery, deliveryReviewedAt }),
      attachment: name && !record.deletionApprovedAt ? { name, size } : null,
    }));
    const mail = email && !record.deletionApprovedAt ? await mailDetail(env, id) : undefined;
    const { emailOnly, ...details } = record;
    if (emailOnly) details.emailOnly = true;
    return Response.json({ ticket: present(details, admin), messages, mail });
  }

  if (post && action === "status") {
    const payload = await (await actionBody(request)).json().catch(() => reject());
    const status = statusValue(payload?.status);
    const update = scoped(`UPDATE support_cases AS c SET status = ?, updated_at = max(updated_at, ?)
      WHERE c.id = ? AND c.deletion_approved_at IS NULL${scope} RETURNING id`, status, Date.now(), id);
    const statements = admin
      ? [audit(db, user, id, "status_" + status, "deletion_approved_at IS NULL AND status != ?", status), update]
      : [update];
    const changed = (await db.batch(statements)).at(-1).results;
    if (!changed.length) reject(await ticket() ? 409 : 404);
    return Response.json({ id });
  }

  if (!post || (id && action !== "replies")) reject(405);
  const record = id ? await ticket() : null;
  if (id) {
    if (!record) reject(404);
    if (record.status !== "open" || record.deletionApprovedAt) reject(409);
  }

  if (admin && !id) reject(403);
  const form = await parseForm(request);
  const body = field(form, "body", 5000);
  const caseId = id || crypto.randomUUID();
  const messageId = crypto.randomUUID();
  const now = Date.now();
  const file = await attachment(form);
  // An expired upload must not publish an empty new case or a broken link.
  const reserved = file ? "EXISTS (SELECT 1 FROM support_file_uploads WHERE message_id = ? AND case_id = ?)" : "1";
  const reservation = file ? [messageId, caseId] : [];
  let target = id;
  let create;
  if (!id) {
    const subject = field(form, "subject", 120);
    const product = field(form, "product", 64);
    const category = field(form, "category", 32);
    if (/[\r\n]/.test(subject) || !products.has(product) || !categories.has(category)) reject();
    target = [subject, product, category];
    create = db.prepare(`INSERT INTO support_cases
      (id, owner_id, author, subject, product, category, created_at, updated_at, last_role)
      SELECT ?, ?, ?, ?, ?, ?, ?, ?, ? WHERE ${reserved}`)
      .bind(caseId, user.id, user.name, subject, product, category, now, now, role, ...reservation);
  }
  const sendEmail = form.has("sendEmail");
  if (sendEmail && (!admin || !email || form.getAll("sendEmail").length !== 1 || form.get("sendEmail") !== "yes")) reject();
  if (record?.emailOnly && (!sendEmail || form.has("file"))) reject();
  const submission = await submissionKey(form, user, target, body, sendEmail, file);
  const previous = await previousSubmission(db, submission);
  if (previous) return previous;
  const contact = sendEmail ? await replyContact(env, email, caseId) : null;
  // STOP or an address change during upload must not leave a reply without its delivery job.
  const recipient = contact ? ` AND EXISTS (SELECT 1 FROM support_mail_contacts a
    WHERE a.case_id = c.id AND a.id = ? AND a.verified_at IS NOT NULL)` : "";
  const insert = scoped(`INSERT INTO support_messages
    (id, case_id, author, role, body, created_at, file_name, file_size, submission_key, submission_digest)
    SELECT ?, c.id, ?, ?, ?, ?, ?, ?, ?, ? FROM support_cases c
    WHERE c.id = ? AND c.status = 'open' AND c.deletion_approved_at IS NULL AND ${reserved}${recipient}${scope}
    RETURNING id`, messageId, user.name, role, body, now, file?.name ?? null, file?.size ?? null,
    submission?.key ?? null, submission?.fingerprint ?? null, caseId, ...reservation, ...(contact ? [contact] : []));
  const key = fileKey(caseId, messageId);
  try {
    if (file) {
      await db.prepare("INSERT INTO support_file_uploads(message_id, case_id, started_at) VALUES (?, ?, ?)")
        .bind(messageId, caseId, now).all();
      await bucket.put(key, file.bytes);
    }
    const statements = create ? [create, insert] : [insert];
    if (admin) statements.push(audit(db, user, caseId, "reply",
      "EXISTS (SELECT 1 FROM support_messages WHERE id = ? AND case_id = ?)", messageId, caseId));
    if (sendEmail) statements.push(queueReply(db, caseId, messageId, now));
    const results = await db.batch(statements);
    if (!results[create ? 1 : 0].results.length) reject(409);
  } catch (error) {
    if (file) await abandonUpload(db, bucket, key, caseId, messageId);
    // The commit may have succeeded before a transport failure. A competing
    // identical request can also have won the unique submission key.
    const committed = await previousSubmission(db, submission);
    if (committed) return committed;
    if (!submission && await db.prepare("SELECT 1 FROM support_messages WHERE id = ? AND case_id = ?")
      .bind(messageId, caseId).first()) return Response.json({ id: caseId });
    if (/support_(case|upload)_quota/.test(error.message || "")) reject(429);
    throw error;
  }
  return Response.json({ id: caseId });
}
