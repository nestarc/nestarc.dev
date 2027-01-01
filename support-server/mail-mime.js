import PostalMime from "postal-mime";

const maxBytes = 256 * 1024;
const maxHeadersSize = 32 * 1024;
const unsafe = /[\x00-\x08\x0b-\x1f\x7f-\x9f\u2028\u2029\u202a-\u202e\u2066-\u2069\ufeff\ufffd]/u;
const automatic = /^(?:postmaster|mailer-daemon|(?:do-?)?no-?reply)(?:\+[^@]+)?@/i;

function reject(status = 400) {
  throw new Response(null, { status });
}

function validDomain(domain) {
  return domain && domain.length <= 253 && domain.includes(".") &&
    domain.split(".").every(label => /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/i.test(label)) &&
    !/\.\d+$/.test(domain);
}

// Intentionally exclude comments, quoted local parts, address literals and SMTPUTF8.
export function normalizeAddress(value) {
  if (typeof value !== "string" || value.length > 254) return null;
  const [local, domain, extra] = value.split("@");
  if (extra !== undefined || !validDomain(domain) || local.length > 64 ||
      !/^[a-z0-9_+%='-]+(?:\.[a-z0-9_+%='-]+)*$/i.test(local)) return null;
  return value.toLowerCase();
}

function mailbox(field, parsed) {
  // The MIME parser's From exposes only the first mailbox. Check the full field too.
  if (!field || field.length > 998) reject();
  const named = /^(?:"[^"\\<>]*"[ \t]*|[^"()<>,:;@\\]*)<([^<>]+)>$/.exec(field);
  const address = normalizeAddress(named ? named[1] : field);
  if (!address || address !== normalizeAddress(parsed?.address)) reject();
  return address;
}

async function readMail({ raw, rawSize }) {
  if (rawSize > maxBytes) reject(413);
  const bytes = new Uint8Array(maxBytes);
  let size = 0;
  const reader = raw.getReader();
  try {
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      if (!(value instanceof Uint8Array)) reject();
      if (size + value.byteLength > maxBytes) {
        await reader.cancel().catch(() => {});
        reject(413);
      }
      bytes.set(value, size);
      size += value.byteLength;
    }
  } finally {
    reader.releaseLock();
  }
  return bytes.subarray(0, size);
}

// RFC 8601 subset for Cloudflare as the receiving MX. Delimiters inside comments
// and quoted values cannot introduce methods. Never use the merged Headers API.
function requireDmarc(field, fromDomain) {
  if (!field || /[^\t\x20-\x7e]/.test(field)) reject();
  let depth = 0, quoted = false, visible = "";
  for (let i = 0; i < field.length; i++) {
    const c = field[i];
    if ((depth || quoted) && c === "\\") {
      i++;
    } else if (quoted) {
      if (c === '"') quoted = false;
    } else if (c === "(") {
      if (++depth > 8) reject();
      visible += " ";
    } else if (c === ")") {
      if (!depth) reject();
      depth--;
    } else if (!depth && c === '"') {
      visible += '""';
      quoted = true;
    } else if (!depth) {
      visible += c;
    }
  }
  if (depth || quoted) reject();
  const [service, ...results] = visible.toLowerCase().split(";").map(value => value.trim());
  if (service !== "mx.cloudflare.net") reject();
  let pass = false;
  for (const result of results) {
    const method = /^(spf|dkim|dmarc|arc|iprev)\s*=\s*(none|pass|fail|softfail|neutral|policy|temperror|permerror)\b/.exec(result);
    if (!method) reject();
    const property = /\s+(reason|(?:smtp|header|body|policy)\.[a-z][a-z0-9_-]*)\s*=\s*(""|[a-z0-9._@:/+=%-]+)/y;
    let seenFrom = false;
    property.lastIndex = method[0].length;
    while (property.lastIndex < result.length) {
      const pair = property.exec(result);
      if (!pair) reject();
      if (method[1] === "dmarc" && pair[1] === "header.from") {
        if (seenFrom || pair[2] !== fromDomain) reject();
        seenFrom = true;
      }
    }
    if (method[1] === "dmarc") {
      if (pass || method[2] !== "pass") reject();
      pass = true;
    }
  }
  if (!pass) reject();
}

const singleton = /^(?:from|sender|reply-to|to|cc|bcc|subject|message-id|return-path|date|auto-submitted|precedence|mime-version|content-.*)$/;
const loop = /^(?:list-.*|resent-.*|(?:x-)?mailing-list|x-loop|x-auto-?reply|x-autorespond|x-auto-response-suppress|feedback-id)$/;

// Restrict the wire format before decoding. In particular a named inline text
// part would otherwise be merged into the customer's plain-text message.
function part(source) {
  const end = source.indexOf("\n\n");
  if (end < 1) reject();
  if (end > maxHeadersSize) reject(413);
  const block = source.slice(0, end);
  if (unsafe.test(block) || /^[ \t]/.test(block)) reject();
  const fields = new Map();
  for (const line of block.replace(/\n(?=[ \t])/g, "").split("\n")) {
    const colon = line.indexOf(":");
    const name = line.slice(0, colon).toLowerCase();
    if (colon < 1 || !/^[!-9;-~]+$/.test(name) || loop.test(name)) reject();
    if (fields.has(name)) {
      if (singleton.test(name)) reject();
      continue; // Keep only the first Authentication-Results in wire order.
    }
    fields.set(name, line.slice(colon + 1).trim());
  }
  if (fields.has("content-id") || fields.has("x-attachment-id") ||
      !/^inline$/i.test(fields.get("content-disposition") ?? "inline") ||
      !/^(?:7bit|8bit|quoted-printable|base64)$/i.test(fields.get("content-transfer-encoding") ?? "7bit")) reject();
  const type = fields.get("content-type") ?? "text/plain";
  if (/^text\/(?:plain|html)(?:\s*;\s*(?:charset|format|delsp)\s*=\s*(?:"[\w.-]+"|[\w.-]+))*$/i.test(type)) {
    return { fields, type: type.split(";")[0].trim().toLowerCase() };
  }
  const match = /^multipart\/alternative\s*;\s*boundary\s*=\s*(?:"([^"]{1,70})"|([^\s;]{1,70}))$/i.exec(type);
  const boundary = match && (match[1] || match[2]);
  if (!boundary || !/^[a-z0-9'()+_,./:=?-]+$/i.test(boundary)) reject();
  return { fields, type: "alternative", boundary, body: source.slice(end + 2) };
}

function checkParts(root) {
  if (root.type === "text/plain") return;
  if (root.type !== "alternative") reject();
  const marker = "--" + root.boundary;
  const lines = root.body.split("\n");
  const types = new Set();
  let start = 0;
  for (let i = 0; i < lines.length; i++) {
    if (!lines[i].startsWith(marker)) continue;
    const delimiter = lines[i].trimEnd();
    if (start) {
      const { type } = part(lines.slice(start, i).join("\n"));
      if (type === "alternative" || types.has(type)) reject();
      types.add(type);
    }
    if (delimiter === marker + "--" && types.has("text/plain")) return;
    if (delimiter !== marker) reject();
    start = i + 1;
  }
  reject();
}

function withoutHistory(text) {
  const lines = text.split("\n");
  const quote = lines.findIndex((line, index) => {
    const start = line.trim();
    if (/^(?:On .{1,500} wrote:|[- ]{2,}(?:Original Message|Forwarded message|원본 메시지)|(?:From|보낸 사람): .+@)/i.test(start)) return true;
    // Gmail wraps its localized attribution across lines on narrow screens.
    if (/^On\s/i.test(start)) {
      const attribution = lines.slice(index, index + 3).map(text => text.trim()).join(" ");
      return /^On .{1,500}<support(?:-test)?@nestarc\.dev>\s+wrote:/i.test(attribution);
    }
    if (!/^\d{4}년\s*\d{1,2}월\s*\d{1,2}일/.test(start)) return false;
    const attribution = lines.slice(index, index + 3).map(text => text.trim()).join(" ");
    return /<support(?:-test)?@nestarc\.dev>\s*님이\s*작성\s*:/i.test(attribution);
  });
  // A '>' inside a build log is not a boundary. Without an attribution,
  // strip only a trailing block of quoted lines.
  if (quote >= 0) return lines.slice(0, quote).join("\n").trim();
  while (lines.length && /^(?:\s*>|\s*$)/.test(lines.at(-1))) lines.pop();
  return lines.join("\n").trim();
}

function plainBody(text, subject) {
  const original = (text ?? "").replace(/\r\n/g, "\n").trim();
  const body = /\[N-[a-f0-9]{32}\]/.test(subject) ? withoutHistory(original) : original;
  if (!body || unsafe.test(body)) reject();
  if (body.length > 5000) reject(413);
  return body;
}

export async function parseMail(message) {
  try {
    const envelope = normalizeAddress(message.from);
    const recipient = normalizeAddress(message.to);
    if (!envelope || automatic.test(envelope) || envelope === recipient || (message.to && !recipient)) reject();
    const raw = await readMail(message);
    const root = part(new TextDecoder("utf-8", { ignoreBOM: true }).decode(raw).replace(/\r\n/g, "\n"));
    const fields = root.fields;
    if (!/^no$/i.test(fields.get("auto-submitted") ?? "no") ||
        !/^(?:normal|first-class)$/i.test(fields.get("precedence") ?? "normal") ||
        fields.get("return-path") === "<>") reject();
    if ((fields.get("subject") ?? "").length > 300) reject(413);
    const id = /^<([a-z0-9_+%='!/-]+(?:\.[a-z0-9_+%='!/-]+)*)@([^<>]+)>$/i.exec(fields.get("message-id"));
    if (!id || id[0].length > 256 || !validDomain(id[2])) reject();
    const messageId = id[1] + "@" + id[2].toLowerCase();
    checkParts(root);
    const mail = await PostalMime.parse(raw, {
      maxHeadersSize, maxPartCount: 3, maxNestingDepth: 1,
      maxRfc822NestingDepth: 0, forceRfc822Attachments: true,
    });
    const address = mailbox(fields.get("from"), mail.from);
    requireDmarc(fields.get("authentication-results"), address.split("@")[1]);
    if (automatic.test(address) || address === recipient || mail.attachments.length) reject();
    if (fields.has("reply-to") && (mail.replyTo?.length !== 1 ||
        mailbox(fields.get("reply-to"), mail.replyTo[0]) !== address)) reject();
    if (fields.has("sender") && mailbox(fields.get("sender"), mail.sender) !== address) reject();
    if (unsafe.test(mail.subject) || mail.subject?.includes("\n")) reject();
    const subject = mail.subject?.replace(/[ \t]+/g, " ").trim();
    if (!subject || /^(?:auto(?:matic)?[- ]?reply|out of office|자동 회신)\s*:/i.test(subject)) reject();
    if (subject.length > 300) reject(413);
    return { address, subject, body: plainBody(mail.text, subject), messageId };
  } catch (error) {
    if ((error instanceof Response && error.status === 413) || error?.code === "EMAXHEADERSIZE") reject(413);
    reject();
  }
}

// Reuse the strict wire-order checks for operator replies, without restricting
// incoming attachments, HTML, or system notifications to the case format.
export function operatorReplyAddress(mail, envelope) {
  try {
    const fields = new Map()
    for (const { key, value } of mail.headers) {
      if (loop.test(key) || (singleton.test(key) && fields.has(key))) return null
      if (!fields.has(key)) fields.set(key, value)
    }
    const sender = mailbox(fields.get('from'), mail.from)
    if (!normalizeAddress(envelope) || automatic.test(envelope) || automatic.test(sender) ||
        sender.endsWith('@nestarc.dev') || fields.get('return-path') === '<>' ||
        !/^no$/i.test(fields.get('auto-submitted') ?? 'no') ||
        !/^(?:normal|first-class)$/i.test(fields.get('precedence') ?? 'normal')) return null
    requireDmarc(fields.get('authentication-results'), sender.split('@')[1])
    return sender
  } catch { return null }
}
