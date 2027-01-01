import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import test from "node:test";
import { approveDeletion, cancelDeletion, deletion, requestDeletion, runRetention } from "../support-server/retention.js";
import worker from "../support-server/retention-worker.js";

const owner = { id: "github:1", admin: false };
const admin = { id: "github:2", admin: true };
const day = 86_400_000;
const start = Date.parse("2024-02-29T12:34:56.789Z");
const status = n => error => error instanceof Response && error.status === n;

function fixture(t, beforeMigration) {
  const sql = new DatabaseSync(":memory:");
  t.after(() => sql.close());
  const migrate = name => sql.exec(readFileSync(new URL("../migrations/" + name + ".sql", import.meta.url), "utf8"));
  migrate("0001_support");
  migrate("0002_support_auth");
  const files = new Set();
  function create(id, count = 1) {
    sql.prepare(`INSERT INTO support_cases (id, owner_id, author, subject, product, category,
      created_at, updated_at, last_role) VALUES (?, ?, 'Name', 'Subject', 'other', 'other', ?, ?, 'customer')`)
      .run(id, owner.id, start, start);
    for (let i = 0; i < count; i++) {
      sql.prepare(`INSERT INTO support_messages (id, case_id, author, role, body, created_at, file_name, file_size)
        VALUES (?, ?, 'Name', 'customer', 'Body', ?, 'private.txt', 7)`).run(id + i, id, start);
      files.add(`support/${id}/${id}${i}`);
    }
  }
  const change = (id, state, now = start) => sql.prepare(
    "UPDATE support_cases SET status = ?, updated_at = ? WHERE id = ?"
  ).run(state, now, id);
  const get = id => sql.prepare("SELECT * FROM support_cases WHERE id = ?").get(id);
  beforeMigration?.({ create, change });
  migrate("0003_support_retention");
  migrate("0004_support_inbox");
  migrate("0005_support_purchase");
  migrate("0006_support_mail");
  migrate("0007_support_guest_deletion");
  migrate("0008_support_mailbox");
  migrate("0009_support_recovery");
  const env = {
    SUPPORT_DB: {
      prepare(text) {
        const statement = sql.prepare(text);
        return {
          bind(...params) {
            return {
              async first() { return statement.get(...params) ?? null; },
              async all() { return { results: statement.all(...params) }; },
              async run() { return statement.run(...params); },
            };
          },
        };
      },
      async batch(queries) {
        sql.exec("BEGIN");
        try {
          const results = [];
          for (const query of queries) results.push(await query.all());
          sql.exec("COMMIT");
          return results;
        } catch (error) {
          sql.exec("ROLLBACK");
          throw error;
        }
      },
    },
    SUPPORT_FILES: { async delete(keys) { for (const key of keys) files.delete(key); } },
  };
  const apply = (now, limit) => runRetention(env, { dryRun: false, now, limit });
  return { env, files, sql, create, get, change, apply };
}

test("migration backfills closed cases, preserves the first closure and restarts the clock on reopen", async t => {
  const { env, files, get, change, apply } = fixture(t, ({ create, change }) => {
    create("old");
    change("old", "closed");
    create("active");
  });
  assert.equal(get("old").closed_at, start);
  assert.equal(get("active").closed_at, null);
  change("old", "closed", start + day);
  assert.equal(get("old").closed_at, start);
  const now = start + 400 * day;
  assert.equal((await runRetention(env, { now })).cases, 1);
  // Reopen after the operator's preview, just before the actual transaction.
  const batch = env.SUPPORT_DB.batch;
  env.SUPPORT_DB.batch = queries => {
    change("old", "open", now);
    env.SUPPORT_DB.batch = batch;
    return batch(queries);
  };
  assert.equal((await apply(now)).files, 0);
  assert.equal(get("old").closed_at, null);
  change("old", "closed", now + 1);
  assert.equal((await apply(now + 90 * day)).files, 0);
  assert.equal(files.size, 2);
  assert.equal((await apply(now + 90 * day + 1)).files, 1);
  assert.deepEqual([...files], ["support/active/active0"]);
});

test("owner request and cancellation, admin approval and audit are conditional and atomic", async t => {
  const { env, get, create, sql, files, apply } = fixture(t);
  create("a");
  const post = (user, action) => deletion(new Request("https://example.invalid/", {
    method: "POST", body: JSON.stringify({ action }),
  }), env, user, "a");
  await assert.rejects(post(null, "request"), status(401));
  await assert.rejects(post(owner, "delete"), status(400));
  await assert.rejects(post(admin, "request"), status(404));
  await assert.rejects(post(admin, "approve"), status(409));
  assert.deepEqual(await (await post(owner, "request")).json(), { id: "a" });
  await assert.rejects(post(owner, "request"), status(409));
  await assert.rejects(post(admin, "cancel"), status(404));
  await assert.rejects(post(owner, "approve"), status(403));
  await post(owner, "cancel");
  assert.equal(get("a").deletion_requested_at, null);
  await assert.rejects(post(admin, "approve"), status(409));
  await requestDeletion(env, owner, "a");
  assert.equal((await apply(start + 500 * day)).cases, 0);
  await approveDeletion(env, admin, "a");
  await assert.rejects(cancelDeletion(env, owner, "a"), status(409));
  await assert.rejects(approveDeletion(env, admin, "a"), status(409));
  assert.ok(get("a").deletion_approved_at);
  assert.equal(files.size, 1);
  const events = () => sql.prepare("SELECT * FROM support_audit_events ORDER BY id").all();
  assert.deepEqual(events().map(row => [row.action, row.actor_id]), [
    ["deletion_request", owner.id], ["deletion_cancel", owner.id],
    ["deletion_request", owner.id], ["deletion_approve", admin.id],
  ]);
  assert.deepEqual(Object.keys(events()[0]), ["id", "case_id", "actor_id", "action", "created_at"]);
  assert.equal((await apply(Date.now())).cases, 1);
  assert.equal(files.size, 0);
  assert.equal(get("a"), undefined);
  assert.deepEqual(events(), []);
  assert.deepEqual(sql.prepare("SELECT * FROM support_messages").all(), []);
});

test("90-day file removal keeps messages until the exact UTC calendar anniversary, including leap day", async t => {
  const { create, change, get, apply, sql } = fixture(t);
  create("a");
  change("a", "closed");
  create("b");
  const regular = Date.parse("2023-03-01T12:34:56.789Z");
  change("b", "closed", regular);
  assert.equal((await apply(regular + 365 * day)).cases, 0);
  assert.equal((await apply(regular + 366 * day)).cases, 1);
  assert.equal((await apply(start + 90 * day - 1)).files, 0);
  assert.equal((await apply(start + 90 * day)).files, 1);
  assert.deepEqual({ ...sql.prepare("SELECT body, file_name, file_size FROM support_messages").get() },
    { body: "Body", file_name: null, file_size: null });
  const anniversary = Date.parse("2025-02-28T12:34:56.789Z");
  assert.equal((await apply(anniversary - 1)).cases, 0);
  assert.equal((await apply(anniversary)).cases, 1);
  assert.equal(get("a"), undefined);
});

test("dry run is read-only, each sweep is bounded and live sessions and windows are preserved", async t => {
  const { env, sql, create, get, change, files, apply } = fixture(t);
  create("a", 2);
  change("a", "closed");
  const now = start + 400 * day;
  const minute = Math.floor(now / 60000);
  sql.prepare("INSERT INTO support_sessions VALUES ('old','1','A',?),('live','2','B',?)").run(now, now + 1);
  sql.prepare("INSERT INTO support_write_limits VALUES ('1',?,1), ('2',?,1)").run(minute - 2, minute);
  const counts = { sessions: 1, limits: 1, files: 1, cases: 0, objects: 1 };
  assert.deepEqual(await runRetention(env, { now, limit: 1 }), { ...counts, dryRun: true });
  await assert.rejects(runRetention(env, { dryRun: "false" }), RangeError);
  await assert.rejects(runRetention(env, { dryRun: false, limit: 0 }), RangeError);
  assert.equal(files.size, 2);
  assert.deepEqual(await apply(now, 1), { ...counts, dryRun: false });
  assert.ok(get("a"));
  assert.equal(files.size, 1);
  assert.equal((await apply(now, 1)).cases, 1);
  assert.deepEqual(await apply(now), { dryRun: false, sessions: 0, limits: 0, files: 0, cases: 0, objects: 0 });
  assert.equal(sql.prepare("SELECT digest FROM support_sessions").get().digest, "live");
  assert.equal(sql.prepare("SELECT github_id FROM support_write_limits").get().github_id, "2");
});

test("cron defaults to preview, keeps an opaque retry after R2 failure and purges it on success", async t => {
  const { env, create, get, files, sql } = fixture(t);
  create("a");
  await requestDeletion(env, owner, "a");
  await approveDeletion(env, admin, "a");
  assert.equal(worker.fetch, undefined);
  const cron = () => worker.scheduled({ scheduledTime: Date.now() }, env);
  const runs = () => sql.prepare("SELECT * FROM support_retention_runs").all();
  await cron();
  assert.deepEqual(runs(), []);
  assert.ok(get("a"));
  env.SUPPORT_RETENTION_APPLY = "true";
  const bucket = env.SUPPORT_FILES;
  env.SUPPORT_FILES = { async delete() { throw new Error("private.txt"); } };
  await assert.rejects(cron(), { message: "Support retention failed" });
  assert.deepEqual(runs(), []);
  assert.equal(get("a"), undefined);
  assert.equal(files.size, 1);
  const queue = () => sql.prepare("SELECT * FROM support_file_deletions").all();
  assert.deepEqual({ ...queue()[0] }, { case_id: "a", message_id: "a0" });
  env.SUPPORT_FILES = bucket;
  await cron();
  assert.equal(files.size, 0);
  assert.deepEqual(queue(), []);
  await cron();
  assert.equal(runs().length, 1);
  assert.equal(runs()[0].slot, 1);
  assert.equal(runs()[0].dry_run, 0);
  assert.ok(runs()[0].completed_at > start);
});
