-- An optional web submission key is scoped to the actor. Both digests are
-- removed with the message. Older clients continue to submit without a key.
ALTER TABLE support_messages ADD COLUMN submission_key TEXT;
ALTER TABLE support_messages ADD COLUMN submission_digest TEXT;
CREATE UNIQUE INDEX support_submission_once ON support_messages(submission_key)
  WHERE submission_key IS NOT NULL;

-- Reserve a distinct R2 object per upload attempt, even during simultaneous
-- retries. No user content or filename is stored in the reservation.
CREATE TABLE support_file_uploads (
  message_id TEXT PRIMARY KEY NOT NULL,
  case_id TEXT NOT NULL,
  started_at INTEGER NOT NULL
);
CREATE INDEX support_upload_started ON support_file_uploads(started_at);

CREATE TRIGGER support_upload_committed AFTER INSERT ON support_messages
WHEN NEW.file_name IS NOT NULL
BEGIN
  DELETE FROM support_file_uploads WHERE message_id = NEW.id AND case_id = NEW.case_id;
END;

-- Abandonment and deletion scheduling are one write. The committed-message
-- trigger above also retires a reservation, but the live file must survive.
CREATE TRIGGER support_upload_abandoned AFTER DELETE ON support_file_uploads
WHEN NOT EXISTS (SELECT 1 FROM support_messages WHERE id = OLD.message_id AND file_name IS NOT NULL)
BEGIN
  INSERT OR IGNORE INTO support_file_deletions(message_id, case_id) VALUES (OLD.message_id, OLD.case_id);
END;

-- Private inbox metadata is encrypted exactly as in support_mailbox_messages.
-- The mail Worker publishes it only once the original is present in R2.
CREATE TABLE support_mailbox_pending (
  id TEXT PRIMARY KEY NOT NULL,
  recipient TEXT NOT NULL,
  metadata TEXT NOT NULL,
  received_at INTEGER NOT NULL,
  check_at INTEGER NOT NULL
);
CREATE INDEX support_mailbox_recheck ON support_mailbox_pending(check_at);

-- Preserve the provider's actual delivery outcome after staff review.
ALTER TABLE support_mail_outbox ADD COLUMN reviewed_at INTEGER;
ALTER TABLE support_mail_outbox ADD COLUMN reviewed_by TEXT;
CREATE INDEX support_delivery_review ON support_mail_outbox(contact_id, status)
  WHERE kind = 'reply' AND reviewed_at IS NULL;
