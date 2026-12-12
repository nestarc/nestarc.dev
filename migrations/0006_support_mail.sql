-- Email is disabled until the site and the delivery Worker are configured.
ALTER TABLE support_cases ADD COLUMN channel TEXT NOT NULL DEFAULT 'web'
  CHECK (channel IN ('web', 'email'));
CREATE INDEX support_email_cases ON support_cases(status, updated_at DESC) WHERE channel = 'email';

-- An unconfirmed sender has no case and cannot post into another conversation.
CREATE TABLE support_mail_intake (
  id TEXT PRIMARY KEY NOT NULL,
  payload TEXT NOT NULL,
  token_hash TEXT NOT NULL UNIQUE,
  expires_at INTEGER NOT NULL
);
CREATE INDEX support_intake_expiry ON support_mail_intake(expires_at);
CREATE TABLE support_mail_contacts (
  id TEXT PRIMARY KEY NOT NULL,
  case_id TEXT UNIQUE NOT NULL REFERENCES support_cases(id) ON DELETE CASCADE,
  address TEXT NOT NULL,
  address_hash TEXT NOT NULL,
  lang TEXT NOT NULL CHECK (lang IN ('ko', 'en')),
  verified_at INTEGER,
  code_hash TEXT,
  expires_at INTEGER,
  attempts INTEGER NOT NULL DEFAULT 0,
  reply_hash TEXT NOT NULL UNIQUE,
  CHECK ((verified_at IS NOT NULL AND expires_at IS NULL AND code_hash IS NULL)
      OR (verified_at IS NULL AND expires_at IS NOT NULL AND code_hash IS NOT NULL))
);
CREATE INDEX support_contact_expiry ON support_mail_contacts(expires_at) WHERE expires_at IS NOT NULL;

-- References only for human replies. Verification material is encrypted and
-- cleared once a send finishes. Removing the contact cancels outstanding work.
CREATE TABLE support_mail_outbox (
  id TEXT PRIMARY KEY NOT NULL,
  contact_id TEXT REFERENCES support_mail_contacts(id) ON DELETE CASCADE,
  intake_id TEXT UNIQUE REFERENCES support_mail_intake(id) ON DELETE CASCADE,
  message_id TEXT UNIQUE REFERENCES support_messages(id) ON DELETE CASCADE,
  challenge TEXT,
  kind TEXT NOT NULL CHECK (kind IN ('code','confirm','reply')),
  status TEXT NOT NULL DEFAULT 'queued' CHECK (status IN ('queued','sending','sent','failed','uncertain')),
  attempts INTEGER NOT NULL DEFAULT 0,
  due_at INTEGER NOT NULL,
  created_at INTEGER NOT NULL,
  CHECK ((kind = 'confirm' AND intake_id IS NOT NULL AND contact_id IS NULL AND message_id IS NULL)
      OR (kind = 'code' AND contact_id IS NOT NULL AND message_id IS NULL AND intake_id IS NULL)
      OR (kind = 'reply' AND contact_id IS NOT NULL AND message_id IS NOT NULL AND intake_id IS NULL))
);
CREATE INDEX support_mail_due ON support_mail_outbox(status,due_at);
CREATE INDEX support_mail_latest ON support_mail_outbox(contact_id,created_at DESC);

CREATE TABLE support_mail_receipts (
  digest TEXT PRIMARY KEY NOT NULL,
  expires_at INTEGER NOT NULL
);
CREATE INDEX support_receipt_expiry ON support_mail_receipts(expires_at);
CREATE TABLE support_mail_limits (
  bucket TEXT PRIMARY KEY NOT NULL,
  requests INTEGER NOT NULL,
  expires_at INTEGER NOT NULL
);
CREATE INDEX support_mail_limits_expiry ON support_mail_limits(expires_at);

CREATE TRIGGER support_mail_erasure AFTER UPDATE OF deletion_approved_at ON support_cases
WHEN NEW.deletion_approved_at IS NOT NULL
BEGIN
  DELETE FROM support_mail_contacts WHERE case_id = NEW.id;
END;

CREATE TRIGGER support_mail_closed AFTER UPDATE OF status ON support_cases
WHEN NEW.status = 'closed'
BEGIN
  DELETE FROM support_mail_contacts WHERE case_id = NEW.id AND verified_at IS NULL;
END;
