-- Operational correspondence has no customer-facing case or attachment URL.
CREATE TABLE support_mailbox_messages (
  id TEXT PRIMARY KEY NOT NULL,
  recipient TEXT NOT NULL,
  metadata TEXT NOT NULL,
  received_at INTEGER NOT NULL,
  read_at INTEGER
);
CREATE INDEX support_mailbox_order ON support_mailbox_messages(received_at DESC, id DESC);
CREATE INDEX support_mailbox_filter ON support_mailbox_messages(recipient, received_at DESC, id DESC);
CREATE INDEX support_mailbox_unread ON support_mailbox_messages(read_at) WHERE read_at IS NULL;

CREATE TABLE support_mailbox_replies (
  id TEXT PRIMARY KEY NOT NULL,
  message_id TEXT NOT NULL REFERENCES support_mailbox_messages(id) ON DELETE CASCADE,
  body TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('queued','sending','sent','failed','uncertain')),
  due_at INTEGER NOT NULL,
  attempts INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX support_mailbox_history ON support_mailbox_replies(message_id, created_at);
CREATE INDEX support_mailbox_dispatch ON support_mailbox_replies(status, due_at);
