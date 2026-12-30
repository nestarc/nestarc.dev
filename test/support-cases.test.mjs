import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import test from "node:test";
import { cases } from "../support-server/cases.js";

const customer = { id: "github:1", name: "Case owner", admin: false };
const other = { id: "github:3", name: "Case owner", admin: false };
const admin = { id: "github:2", name: "Agent", admin: true };
const data = { subject: "Install help", product: "outbox", category: "technical", body: "My question" };
const log = new File(["hello\n"], "테스트.log");

function fixture(t) {
  const sql = new DatabaseSync(":memory:");
  t.after(() => sql.close());
  const migrations = new URL("../migrations/", import.meta.url);
  for (const file of readdirSync(migrations).filter(f => f.endsWith(".sql")).sort())
    sql.exec(readFileSync(new URL(file, migrations), "utf8"));
  const files = new Map();
  const env = {
    SUPPORT_DB: {
      prepare(text) {
        const statement = sql.prepare(text);
        return {
          bind(...params) {
            return {
              async first() { return statement.get(...params) ?? null; },
              async all() { return { results: statement.all(...params) }; },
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
    SUPPORT_FILES: {
      async get(key) { return files.has(key) ? { body: files.get(key) } : null; },
      async put(key, bytes) { files.set(key, bytes); },
      async delete(key) { files.delete(key); },
    },
  };

  async function call(user, path = "/cases", fields, intent = true) {
    const url = new URL(path, "https://example.invalid");
    let body;
    if (fields) {
      if (path.endsWith("/status") || path.endsWith("/deletion")) body = JSON.stringify(fields);
      else {
        body = new FormData();
        for (const [key, value] of Object.entries(fields)) {
          for (const item of [].concat(value)) body.append(key, item);
        }
      }
    }
    const request = new Request(url, { method: body ? "POST" : "GET", body,
      headers: intent ? { "X-Nestarc-Support": "1" } : {} });
    try {
      const response = await cases(request, env, user, url.pathname);
      return response.headers.has("Content-Disposition") ? response : await response.json();
    } catch (error) {
      if (error instanceof Response) return error.status;
      throw error;
    }
  }
  return { call, sql, files, env };
}

test("access uses account IDs even when display names match, including files, replies, and status", async t => {
  const { call } = fixture(t);
  const { id } = await call(customer, "/cases", { ...data, file: log });
  const path = "/cases/" + id;
  const { ticket, messages } = await call(admin, path);
  assert.equal(ticket.id, id);
  assert.equal(ticket.author, customer.name);
  assert.equal(ticket.lastRole, "customer");
  assert.equal(ticket.status, "open");
  assert.ok(ticket.createdAt > 1e12);
  assert.deepEqual(Object.keys(ticket).sort(),
    ["author", "category", "createdAt", "deletionApprovedAt", "deletionRequestedAt", "id", "lastRole", "product", "status", "subject", "unread", "updatedAt"]);
  assert.deepEqual(messages[0].attachment, { name: log.name, size: log.size });
  const file = path + "/files/" + messages[0].id;
  for (const user of [customer, admin]) {
    const response = await call(user, file);
    assert.equal(await response.text(), "hello\n");
    assert.equal(response.headers.get("X-Content-Type-Options"), "nosniff");
    assert.match(response.headers.get("Content-Disposition"), /^attachment;.*filename\*=UTF-8''%/);
    assert.match(response.headers.get("Cache-Control"), /no-store/);
  }
  assert.equal(await call(null, file), 401);
  assert.deepEqual(await call(other), { cases: [], more: false, counts: { open: 0, awaiting: 0, unread: 0, deletion: 0 } });
  assert.equal(await call(other, path), 404);
  assert.equal(await call(other, file), 404);
  assert.equal(await call(other, path + "/replies", { body: "anything" }), 404);
  assert.equal(await call(other, path + "/status", { status: "closed" }), 404);
  const second = await call(other, "/cases", data);
  assert.equal(await call(other, "/cases/" + second.id + "/files/" + messages[0].id), 404);
  assert.equal((await call(admin)).cases.length, 2);
});

test("retired product cases remain readable but cannot be created or linked to a purchase", async t => {
  const { call, sql } = fixture(t);
  const product = "outbox-console";
  assert.equal(await call(customer, "/cases", { ...data, product }), 400);
  const { id } = await call(customer, "/cases", data);
  const path = "/cases/" + id;
  assert.equal((await call(customer, path)).ticket.product, "outbox");
  sql.prepare("UPDATE support_cases SET product = ? WHERE id = ?").run(product, id);
  assert.equal(await call(customer, path + "/purchase", { code: "unused" }), 404);
  const thread = await call(customer, path);
  assert.equal(thread.ticket.product, product);
  assert.equal(thread.messages[0].body, data.body);
  assert.equal("purchase" in thread, false);
  assert.equal(await call(other, path), 404);
  assert.deepEqual(await call(admin, path + "/replies", { body: "Reply" }), { id });
});

test("admins and owners reply, close and reopen, preserving history and last author role", async t => {
  const { call } = fixture(t);
  const { id } = await call(customer, "/cases", data);
  const path = "/cases/" + id;
  const reply = path + "/replies";
  const status = path + "/status";
  assert.deepEqual(await call(admin, reply, { body: "Reply" }), { id });
  const { ticket, messages } = await call(customer, path);
  assert.equal(ticket.lastRole, "admin");
  assert.ok(ticket.updatedAt >= ticket.createdAt);
  assert.deepEqual(messages.map(m => [m.body, m.author, m.role, m.attachment]), [
    [data.body, customer.name, "customer", null],
    ["Reply", admin.name, "admin", null],
  ]);
  for (const actor of [admin, customer]) {
    assert.deepEqual(await call(actor, status, { status: "closed" }), { id });
    assert.equal((await call(customer)).cases.length, 0);
    assert.equal((await call(admin, "/cases?status=closed")).cases[0].id, id);
    for (const user of [customer, admin]) {
      assert.equal(await call(user, reply, { body: "Late" }), 409);
    }
    assert.deepEqual(await call(actor, status, { status: "open" }), { id });
  }
  assert.equal(await call(customer, status, { status: "retired" }), 400);
  assert.deepEqual(await call(customer, reply, { body: "Thanks" }), { id });
  assert.equal((await call(admin)).cases[0].lastRole, "customer");
  assert.equal((await call(customer, path)).messages.length, 3);
});

test("paginated list and literal partial searches stay scoped", async t => {
  const { call, sql } = fixture(t);
  for (let i = 0; i < 26; i++) {
    const { id } = await call(customer, "/cases", { ...data, subject: "Topic " + i });
    sql.prepare("UPDATE support_cases SET updated_at = ? WHERE id = ?").run(i, id);
  }
  const first = await call(customer);
  assert.equal(first.cases.length, 25);
  assert.equal(first.more, true);
  assert.equal(first.cases[0].subject, "Topic 25");
  const second = await call(customer, "/cases?offset=25");
  assert.equal(second.cases.length, 1);
  assert.equal(second.more, false);
  assert.equal(second.cases[0].subject, "Topic 0");
  assert.equal((await call(customer, "/cases?q=PIC%2024")).cases.length, 1);
  assert.equal((await call(customer, "/cases?q=%25")).cases.length, 0);
  assert.equal((await call(other, "/cases?q=Topic")).cases.length, 0);
  assert.equal(await call(admin, "/cases?offset=-1"), 400);
  assert.equal(await call(admin, "/cases?status=invalid"), 400);
});

test("field and file validation precedes persistence", async t => {
  const { call, files } = fixture(t);
  for (const changes of [
    { body: " " }, { body: "x".repeat(5001) }, { subject: "x".repeat(121) },
    { product: "unknown" }, { category: "unknown" }, { file: [log, log] }, { extra: log },
    { file: new File(["text"], "sample.png") }, { file: new File(["text"], "sample.jpg") },
    { file: new File(["text"], "sample.pdf") }, { file: new File(["a\0b"], "sample.txt") },
    { file: new File([new Uint8Array([255])], "invalid.log") },
  ]) assert.equal(await call(customer, "/cases", { ...data, ...changes }), 400);
  const big = new File([new Uint8Array(5242881)], "large.txt");
  assert.equal(await call(customer, "/cases", { ...data, file: big }), 413);
  assert.equal(files.size, 0);
  assert.equal((await call(admin)).cases.length, 0);
  const { id } = await call(customer, "/cases", {
    ...data, body: "x".repeat(5000), subject: "x".repeat(120), file: new File(["ok"], "demo.txt"),
  });
  assert.ok(id);
  assert.equal(files.size, 1);
});

test("database errors roll back case and remove uploads, including a mid-upload close", async t => {
  const { call, sql, files, env } = fixture(t);
  sql.exec(`CREATE TRIGGER fail_message BEFORE INSERT ON support_messages
    BEGIN SELECT RAISE(ABORT, 'write failure'); END;`);
  await assert.rejects(call(customer, "/cases", { ...data, file: log }), /write failure/);
  assert.equal(files.size, 0);
  assert.equal((await call(admin)).cases.length, 0);
  sql.exec("DROP TRIGGER fail_message");
  const { id } = await call(customer, "/cases", data);
  const path = "/cases/" + id;
  env.SUPPORT_FILES.put = async (key, bytes) => {
    files.set(key, bytes);
    await call(admin, path + "/status", { status: "closed" });
  };
  assert.equal(await call(customer, path + "/replies", { body: "Late", file: log }), 409);
  assert.equal(files.size, 0);
  assert.equal((await call(admin, path)).messages.length, 1);
});

test("the same private inbox accepts catalog packages and tools", async t => {
  const { call } = fixture(t);
  for (const product of ["tenancy", "audit-log", "mcp-guard", "other"]) {
    const { id } = await call(customer, "/cases", { ...data, product });
    assert.equal((await call(admin, "/cases/" + id)).ticket.product, product);
  }
});

test("receipt and counts belong to the customer and are independent from the admin queue", async t => {
  const { call, sql } = fixture(t);
  const { id } = await call(customer, "/cases", data);
  const path = "/cases/" + id;
  assert.equal((await call(admin, "/cases?filter=awaiting")).counts.awaiting, 1);
  assert.equal(await call(customer, "/cases?filter=awaiting"), 400);
  assert.equal(await call(admin, "/cases?filter=unread"), 400);
  await call(admin, path + "/replies", { body: "First reply" });
  assert.equal((await call(admin, "/counts")).awaiting, 0);
  assert.equal((await call(customer, "/cases?filter=unread")).cases[0].unread, true);
  assert.equal((await call(other, "/counts")).unread, 0);
  await call(admin, path);
  await call(customer, path, null, false);
  assert.equal((await call(customer, "/counts")).unread, 1);
  assert.equal((await call(customer, path)).ticket.unread, false);
  assert.equal((await call(customer, "/counts")).unread, 0);
  await call(admin, path + "/replies", { body: "Second reply" });
  await call(admin, path + "/status", { status: "closed" });
  assert.equal((await call(customer, "/cases?filter=unread")).cases.length, 1);
  assert.deepEqual(sql.prepare("SELECT action FROM support_audit_events ORDER BY id").all().map(r => r.action),
    ["reply", "reply", "status_closed"]);
});

test("deletion request is reversible before approval and approved cases are locked", async t => {
  const { call } = fixture(t);
  const { id } = await call(customer, "/cases", { ...data, file: log });
  const path = "/cases/" + id;
  const file = path + "/files/" + (await call(customer, path)).messages[0].id;
  const change = (who, action) => call(who, path + "/deletion", { action });
  assert.equal(await change(other, "request"), 404);
  assert.deepEqual(await change(customer, "request"), { id });
  assert.equal((await call(admin, "/cases?filter=deletion")).counts.deletion, 1);
  assert.deepEqual(await change(customer, "cancel"), { id });
  assert.equal(await change(admin, "approve"), 409);
  await change(customer, "request");
  assert.equal(await change(customer, "approve"), 403);
  assert.deepEqual(await change(admin, "approve"), { id });
  assert.equal(await change(customer, "cancel"), 409);
  for (const user of [customer, admin]) {
    assert.equal(await call(user, path + "/replies", { body: "Blocked" }), 409);
    assert.equal(await call(user, path + "/status", { status: "closed" }), 409);
    assert.equal(await call(user, file), 404);
  }
});

test("per-account rolling case and file limits roll back both storage writes", async t => {
  const { call, files, sql } = fixture(t);
  const { id } = await call(customer, "/cases", data);
  for (let i = 1; i < 30; i++) await call(customer, "/cases", data);
  assert.equal(await call(customer, "/cases", { ...data, file: log }), 429);
  assert.equal(files.size, 0);
  assert.ok((await call(other, "/cases", data)).id);
  for (let i = 0; i < 10; i++) sql.prepare(`INSERT INTO support_messages
    (id, case_id, author, role, body, created_at, file_name, file_size)
    VALUES (?, ?, 'owner', 'customer', 'test', ?, 'demo.txt', 5242880)`).run("qa" + i, id, Date.now());
  assert.equal(await call(customer, "/cases/" + id + "/replies", { body: "File", file: log }), 429);
  assert.equal(files.size, 0);
  assert.deepEqual(await call(customer, "/cases/" + id + "/replies", { body: "No file" }), { id });
});

test("status and removal actions reject oversized payloads before parsing", async t => {
  const { call } = fixture(t);
  const { id } = await call(customer, "/cases", data);
  const excess = { extra: "x".repeat(300) };
  assert.equal(await call(customer, "/cases/" + id + "/status", { status: "closed", ...excess }), 413);
  assert.equal(await call(customer, "/cases/" + id + "/deletion", { action: "request", ...excess }), 413);
  assert.equal((await call(customer, "/cases/" + id)).ticket.status, "open");
});
