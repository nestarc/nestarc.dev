import assert from "node:assert/strict";
import test from "node:test";
import { normalizeAddress, parseMail } from "../support-server/mail-mime.js";

const auth = "mx.cloudflare.net; spf=pass; dkim=pass; dmarc=pass";
const tag = "[N-0123456789abcdef0123456789abcdef]";
const defaults = {
  "Authentication-Results": auth,
  From: '"Kim, Hana" <Customer+Tag@EXAMPLE.com>',
  Subject: "Re: " + tag + " Help",
  "Message-ID": "<Az.321+test@Mail.Example.com>",
  "Content-Type": "text/plain; charset=UTF-8",
};

function incoming(headers = {}, body = "Hello", overrides = {}) {
  const lines = Object.entries({ ...defaults, ...headers })
    .filter(([, value]) => value !== null).map(([name, value]) => name + ": " + value);
  const raw = new Blob([[...lines, "", body].join("\n").replaceAll("\n", "\r\n")]);
  return {
    raw: raw.stream(), rawSize: raw.size, from: "bounce+123@sender.example", to: "support@example.org",
    headers: new Headers({ "Authentication-Results": auth }),
    ...overrides,
  };
}

async function denied(message, status = 400) {
  await assert.rejects(parseMail(message), e => e instanceof Response && e.status === status && e.body === null);
}

test("normalizes only a simple mailbox, retaining plus tags", () => {
  assert.equal(normalizeAddress("AB+c.d@EXAMPLE.co.uk"), "ab+c.d@example.co.uk");
  for (const value of [null, "", " A@b.com", "A <a@b.com>", "a..b@a.b", "a@a.b\n", "a@b.com,c@d.com",
    "a@-b.org", "a@b-.org", "a@b..org", "a@b.org.", "a@b@c.org", "a@localhost", "a@example.org\r\nTo: other",
    "a".repeat(65) + "@x.org", "a@" + "b".repeat(64) + ".org"]) assert.equal(normalizeAddress(value), null);
});

test("single From can differ from envelope, folds and UTF-8 decode without leaking reply history", async () => {
  const message = incoming({
    Subject: "=?UTF-8?B?66y47J2Y?=\n " + tag, "Reply-To": "Customer+tag@example.com", "Auto-Submitted": "no",
    "Content-Transfer-Encoding": "quoted-printable",
  }, "=EC=95=88=EB=85=95\n\nOn Wednesday, Support wrote:\n> old");
  assert.deepEqual(await parseMail(message), {
    address: "customer+tag@example.com", subject: "문의 " + tag, body: "안녕", messageId: "Az.321+test@mail.example.com",
  });
});

test("removes the Korean Gmail attribution from replies and opt-outs", async () => {
  for (const text of ["회신 확인", "STOP"]) {
    for (const wrap of [" ", "\n"]) {
      const header = "2026년 12월 12일 (토) 오후 7:37, Nestarc" + wrap + "<support-test@nestarc.dev>님이 작성:";
      const parsed = await parseMail(incoming({}, text + "\n\n" + header + "\n\n> 이전 답변"));
      assert.equal(parsed.body, text);
    }
  }
  const normal = "2026년 12월 12일 오후 7시부터 문제가 발생했습니다.";
  assert.equal((await parseMail(incoming({}, normal))).body, normal);
});

test("accepts East Asian UTF-8, encoded Gmail subjects, structured message IDs and safe line folding", async () => {
  const messageId = "CAKi-fS=4_d+xnH1v5_Rhj6+ChgT6x7C4G2kN1Fa91-Gmg6WmZA@mail.gmail.com";
  const encoded = text => "=?UTF-8?B?" + Buffer.from(text).toString("base64") + "?=";
  for (const example of ["문의 및 확인", "测试中文邮件"]) {
    for (const Subject of [example + " " + tag, encoded(example) + "\n " + tag]) {
      const msg = await parseMail(incoming({
        From: "张三 <person@gmail.com>", Subject, "Message-ID": "<" + messageId + ">",
        "Authentication-Results": "mx.cloudflare.net; dkim=pass header.d=gmail.com header.b=abc123==;\n" +
          " spf=pass smtp.mailfrom=person@gmail.com; dmarc=pass header.from=gmail.com; arc=none",
      }, example));
      assert.deepEqual(msg, { address: "person@gmail.com", subject: example + " " + tag, body: example, messageId });
    }
  }
  // PostalMime canonicalizes encoded CR/LF into a space before returning the subject.
  assert.equal((await parseMail(incoming({ Subject: "=?utf-8?Q?x=0D=0Ay?=" }))).subject, "x y");
});

test("only the first raw Authentication-Results is evaluated, including folded fields", async () => {
  const cloudflare = 'MX.Cloudflare.net;\n dkim=fail reason="quoted; dmarc=fail"; dkim=pass header.d=example.com;\n' +
    ' spf=pass smtp.mailfrom=bounce@sender.example; dmarc=PASS (p=reject (nested)) header.from=example.com';
  const mail = await parseMail(incoming({ "Authentication-Results": cloudflare, "authentication-results": "other; dmarc=fail" }));
  assert.equal(mail.body, "Hello");
  await denied(incoming({ "Authentication-Results": null }));
  for (const value of [
    "mx.cloudflare.net; spf=pass; dkim=pass", "mx.cloudflare.net; dmarc=fail", "mx.cloudflare.net.evil; dmarc=pass",
    "unknown; dmarc=pass", "mx.cloudflare.net; dmarc=pass; dmarc=fail", "mx.cloudflare.net; dmarc=pass; dmarc=pass",
    'mx.cloudflare.net; spf=pass reason="x; dmarc=pass"', 'mx.cloudflare.net; dkim=pass reason="escaped \\"; dmarc=pass"',
    "mx.cloudflare.net; dkim=pass (nested (note); dmarc=pass)", "mx.cloudflare.net; dmarc=pass (unfinished",
    'mx.cloudflare.net; dmarc=pass reason="unfinished', "mx.cloudflare.net; dmarc=pass, spf=fail",
    "mx.cloudflare.net; dmarc=pass header.from=other.example", "mx.cloudflare.net; dmarc=pass header.from=example.com header.from=example.com",
    "mx.cloudflare.net; spf=unrecognized; dmarc=pass", "mx.cloudflare.net; dmarc=passx", "mx.cloudflare.net; dmarc=pass; junk", "mx.cloudflare.net; dmarc=pass header.from=",
    "mx.cloudflare.net; dmarc=pass; spf=fail)", "mx.cloudflare.net; dmarc=pa(comment)ss",
  ]) await denied(incoming({ "Authentication-Results": value, "authentication-results": auth }));
});

test("rejects ambiguous senders, replies, invalid fields and duplicate singleton headers", async () => {
  for (const from of ["", "<>", null, "bad from", "support@example.org"]) await denied(incoming({}, "x", { from }));
  for (const From of [null, "", "a@example.org, b@example.org", "One <a@example.org>, Two <b@example.org>",
    "a@example.com <b@example.org>", "Name <a@example.org> (comment)", "support@example.org", "user@ex (c).com",
    "a@b.com; garbage", "Team: x@b.org;", "a@b.org\nFrom: x@b.org"]) await denied(incoming({ From }));
  for (const headers of [
    { "Reply-To": "someone@example.org" }, { "Reply-To": "customer+tag@example.com, foo@example.com" },
    { "Reply-To": "" }, { Sender: "other@example.org" }, { "From ": "other@example.org" },
    { Subject: null }, { Subject: "a\0b" }, { Subject: "=?utf-8?Q?x=00y?=" },
    { "Message-ID": null }, { "Message-ID": "not-an-id" }, { "Message-ID": "<a@x.org> <b@x.org>" },
    { from: defaults.From }, { "message-id": defaults["Message-ID"] }, { subject: "extra" },
    { "Reply-To": "customer+tag@example.com", "reply-to": "customer+tag@example.com" }, { "content-type": "text/plain" },
  ]) await denied(incoming(headers));
});

test("does not ingest machine replies, bounce mail or lists", async () => {
  for (const headers of [
    { "Auto-Submitted": "auto-replied" }, { "Auto-Submitted": "auto-generated" }, { "Return-Path": "<>" },
    { "List-Id": "newsletter.example" }, { "List-Unsubscribe": "mailto:test@example.com" }, { Precedence: "bulk" },
    { "X-Autoreply": "yes" }, { "X-Loop": "ticket" }, { "X-Auto-Response-Suppress": "All" },
    { From: "mailer-daemon@example.com" }, { From: "no-reply@sender.example" }, { Subject: "Automatic reply: away" },
  ]) await denied(incoming(headers));
});

test("uses only real text/plain, rejects attachments, inline files, malformed structures and nested mail", async () => {
  const headers = { "Content-Type": 'multipart/alternative;\n boundary="alt"' };
  const parts = value => "--alt\nContent-Type: text/plain\nContent-Transfer-Encoding: base64\n\nSGVsbG8=\n--alt\n" +
    value + "\n\nsecret\n--alt--";
  const message = await parseMail(incoming(headers, parts("Content-Type: text/html")));
  assert.equal(message.body, "Hello");
  for (const part of [
    "Content-Type: text/plain", "Content-Type: text/html; name=file.html",
    "Content-Type: text/html\nContent-Disposition: inline; filename=log.txt",
    "Content-Type: image/png\nContent-Disposition: inline", "Content-Type: text/html\nContent-ID: <a>",
    "Content-Type: application/pdf", "Content-Type: message/rfc822", "Content-Type: multipart/alternative; boundary=x",
  ]) await denied(incoming(headers, parts(part)));
  await denied(incoming(headers, parts("Content-Type: text/html").replace("--alt--", "")));
  await denied(incoming({ "Content-Type": "text/html" }, "<b>hello</b>"));
  await denied(incoming({ "Content-Disposition": "attachment" }));
  await denied(incoming({ "Content-Type": "text/plain; name*=utf-8''a.txt" }));
  for (const body of ["", "\t", "> quoted only", "hi\0there", "hi\u202ethere"]) await denied(incoming({}, body));
});

test("only tagged replies strip quoted history, preserving terminal output inside the message", async () => {
  const Subject = "Install fails";
  const build = "Install fails.\n\n> npm run build\n> tsc\n\nTS2322: Type error.\nWhat next?";
  const history = "\n\nOn Wednesday, Support wrote:\n> old";
  const original = build + history;
  assert.equal((await parseMail(incoming({ Subject }, original))).body, original);
  assert.equal((await parseMail(incoming({ Subject }, "> npm run build"))).body, "> npm run build");
  assert.equal((await parseMail(incoming({}, build))).body, build);
  assert.equal((await parseMail(incoming({}, build + history))).body, build);
  assert.equal((await parseMail(incoming({}, build + "\n\n> old\n> quoted"))).body, build);
  await denied(incoming({ Subject }, "log\n> " + "x".repeat(5000)), 413);
  await denied(incoming({ Subject }, "log\n> \u202e"));
});

test("bounds declared size and actual streamed bytes, headers, body and subject", async () => {
  const max = 256 * 1024;
  await denied(incoming({}, "hi", { rawSize: max + 1 }), 413);
  let cancelled = false;
  const raw = new ReadableStream({
    start(controller) { controller.enqueue(new Uint8Array(max)); controller.enqueue(new Uint8Array(1)); },
    cancel() { cancelled = true; },
  });
  await denied(incoming({}, "hi", { raw, rawSize: 1 }), 413);
  assert.equal(cancelled, true);
  await denied(incoming({ "X-Large": "a".repeat(32768) }), 413);
  await denied(incoming({ Subject: "a".repeat(301) }), 413);
  await denied(incoming({}, "a".repeat(5001)), 413);
  const mail = await parseMail(incoming({ Subject: "a".repeat(300) }, "a".repeat(5000)));
  assert.equal(mail.subject.length, 300);
  assert.equal(mail.body.length, 5000);
});

test("removes wrapped English Gmail attributions only for Nestarc replies", async () => {
  for (const text of ["Reply received", "STOP"]) {
    for (const header of [
      "On Sat, Dec 12, 2026 at 8:55 PM Nestarc\n<support@nestarc.dev> wrote:",
      "On Sat, Dec 12, 2026 at 8:55 PM\nNestarc <support@nestarc.dev>\nwrote:",
      "On Sat, Dec 12, 2026 at 8:55 PM Nestarc <support-test@nestarc.dev>\nwrote:",
    ]) {
      const parsed = await parseMail(incoming({}, text + "\n\n" + header + "\n\n> Previous message"));
      assert.equal(parsed.body, text);
    }
  }
  const normal = "On second thought, I need help.\nI sent the logs to <support@nestarc.dev>.";
  assert.equal((await parseMail(incoming({}, normal))).body, normal);
});
