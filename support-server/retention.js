function reject(status) {
  throw new Response(null, { status });
}

async function change(env, user, id, action, proof = null) {
  if (!user?.id) reject(401);
  const approve = action === "approve";
  if (approve && user.admin !== true) reject(403);

  const now = Date.now();
  const db = env.SUPPORT_DB;
  const scope = approve ? "id = ?" : "id = ? AND owner_id = ?";
  const params = approve ? [id] : [id, user.id];
  const check = proof ? ` AND channel = 'email' AND EXISTS (
    SELECT 1 FROM support_mail_intake WHERE deletion_case_id = support_cases.id
    AND token_hash = ? AND expires_at > ?)` : "";
  const args = proof ? [...params, proof.digest, now] : params;
  const condition = `${scope}${check} AND deletion_approved_at IS NULL AND deletion_requested_at IS
    ${action === "request" ? "NULL" : "NOT NULL"}`;
  const column = approve ? "deletion_approved_at" : "deletion_requested_at";
  // Both statements see the same eligibility inside the D1 transaction.
  const writes = [
    db.prepare(`INSERT INTO support_audit_events(case_id, actor_id, action, created_at)
      SELECT id, ?, ?, ? FROM support_cases WHERE ${condition}`)
      .bind(user.id, "deletion_" + action, now, ...args),
    db.prepare(`UPDATE support_cases SET ${column} = ? WHERE ${condition} RETURNING id`)
      .bind(action === "cancel" ? null : now, ...args),
  ];
  if (proof) {
    // Consume the emailed token in the same transaction as the audit and state change.
    // The page can undo its request until the original expiry, without another email.
    writes.push(db.prepare(`DELETE FROM support_mail_outbox WHERE intake_id IN (
      SELECT id FROM support_mail_intake WHERE deletion_case_id = ? AND token_hash = ?)`)
      .bind(id, proof.digest));
    writes.push(proof.replacement
      ? db.prepare(`UPDATE support_mail_intake SET token_hash = ?, payload = ''
          WHERE deletion_case_id = ? AND token_hash = ? AND expires_at > ?`)
        .bind(proof.replacement, id, proof.digest, now)
      : db.prepare("DELETE FROM support_mail_intake WHERE deletion_case_id = ? AND token_hash = ?")
        .bind(id, proof.digest));
  }
  const [, changed] = await db.batch(writes);
  if (!changed.results.length) {
    const visible = await db.prepare(`SELECT id FROM support_cases WHERE ${scope}`).bind(...params).first();
    reject(visible ? 409 : 404);
  }
  return Response.json({ id });
}

export function guestDeletion(env, id, action, digest, replacement) {
  if (!["request", "cancel"].includes(action) || !digest) reject(400);
  return change(env, { id: "mail:" + id }, id, action, { digest, replacement });
}

export const requestDeletion = (env, user, id) => change(env, user, id, "request");
export const cancelDeletion = (env, user, id) => change(env, user, id, "cancel");
export const approveDeletion = (env, user, id) => change(env, user, id, "approve");

export async function deletion(request, env, user, id) {
  const payload = await request.json().catch(() => reject(400));
  switch (payload?.action) {
    case "request": return requestDeletion(env, user, id);
    case "cancel": return cancelDeletion(env, user, id);
    case "approve": return approveDeletion(env, user, id);
    default: reject(400);
  }
}

const day = 86_400_000;

// SQLite rolls Feb 29 forward to Mar 1 by default. Clamp to the final day
// of February instead, preserving the original UTC time and milliseconds.
const anniversary = `unixepoch(closed_at / 1000, 'unixepoch', '+12 months') * 1000
  + closed_at % 1000 - CASE WHEN strftime('%m-%d', closed_at / 1000, 'unixepoch') = '02-29'
    THEN ${day} ELSE 0 END`;

export async function runRetention(env, { dryRun = true, now = Date.now(), limit = 50 } = {}) {
  if (typeof dryRun !== "boolean" || !Number.isSafeInteger(now) || now < 0 ||
      !Number.isInteger(limit) || limit < 1 || limit > 50) throw new RangeError("Invalid retention options");
  const db = env.SUPPORT_DB;
  const bucket = env.SUPPORT_FILES;
  if (!dryRun && !bucket?.delete) throw new Error("Missing SUPPORT_FILES binding");

  // Recheck eligibility in each write. No stale list of case IDs can purge a
  // reopened case. The dry run projects the same bounded set of detachments.
  function sweep(write, select, ...params) {
    const sql = dryRun ? `SELECT 1 FROM (${select})` : `${write} IN (${select}) RETURNING 1`;
    return db.prepare(sql).bind(...params);
  }
  const files = `SELECT m.seq FROM support_messages m JOIN support_cases c ON c.id = m.case_id
    WHERE m.file_name IS NOT NULL AND (c.deletion_approved_at IS NOT NULL OR
      (c.status = 'closed' AND c.closed_at <= ?))
    ORDER BY c.deletion_approved_at IS NULL, m.seq LIMIT ?`;
  const fileParams = [now - 90 * day, limit];
  const [sessions, limits, detached, cases, abandoned] = await db.batch([
    sweep("DELETE FROM support_sessions WHERE digest",
      "SELECT digest FROM support_sessions WHERE expires_at <= ? ORDER BY expires_at LIMIT ?", now, limit),
    sweep("DELETE FROM support_write_limits WHERE github_id",
      "SELECT github_id FROM support_write_limits WHERE window < ? ORDER BY window LIMIT ?",
      Math.floor(now / 60000) - 1, limit),
    sweep("UPDATE support_messages SET file_name = NULL, file_size = NULL WHERE seq", files, ...fileParams),
    sweep("DELETE FROM support_cases WHERE id",
      `SELECT id FROM support_cases c WHERE (deletion_approved_at IS NOT NULL OR
        (status = 'closed' AND ${anniversary} <= ?))
        AND NOT EXISTS (SELECT 1 FROM support_messages WHERE case_id = c.id AND file_name IS NOT NULL
          ${dryRun ? `AND seq NOT IN (${files})` : ""})
        ORDER BY deletion_approved_at IS NULL, closed_at, id LIMIT ?`,
      now, ...(dryRun ? fileParams : []), limit),
    sweep("DELETE FROM support_file_uploads WHERE message_id",
      "SELECT message_id FROM support_file_uploads WHERE started_at <= ? ORDER BY started_at LIMIT ?",
      now - day, limit),
  ]);
  const { results: pending } = await db.prepare(
    "SELECT case_id, message_id FROM support_file_deletions ORDER BY rowid LIMIT ?"
  ).bind(limit).all();
  if (!dryRun && pending.length) {
    // R2 batch deletion is idempotent. Only acknowledge after success, even
    // if this worker or D1 fails between these two calls.
    await bucket.delete(pending.map(row => `support/${row.case_id}/${row.message_id}`));
    await db.prepare(`DELETE FROM support_file_deletions WHERE message_id IN
      (${pending.map(() => "?").join(",")})`).bind(...pending.map(row => row.message_id)).run();
  }
  return {
    dryRun, sessions: sessions.results.length, limits: limits.results.length,
    files: detached.results.length, cases: cases.results.length,
    objects: dryRun ? Math.min(limit, pending.length + detached.results.length + abandoned.results.length) : pending.length,
  };
}
