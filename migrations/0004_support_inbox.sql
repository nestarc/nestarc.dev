-- One customer per case. A receipt only covers messages returned by the read.
ALTER TABLE support_cases ADD COLUMN latest_admin_seq INTEGER NOT NULL DEFAULT 0;
ALTER TABLE support_cases ADD COLUMN seen_admin_seq INTEGER NOT NULL DEFAULT 0;
UPDATE support_cases SET latest_admin_seq = COALESCE((
  SELECT max(seq) FROM support_messages WHERE case_id = support_cases.id AND role = 'admin'
), 0);
-- Historical messages have no receipt history. Start tracking new replies at rollout.
UPDATE support_cases SET seen_admin_seq = latest_admin_seq;

CREATE TRIGGER support_agent_message AFTER INSERT ON support_messages
WHEN NEW.role = 'admin'
BEGIN
  UPDATE support_cases SET latest_admin_seq = NEW.seq WHERE id = NEW.case_id;
END;

CREATE INDEX support_cases_new ON support_cases(owner_id, created_at);
CREATE INDEX support_uploaded_at ON support_messages(created_at, case_id)
  WHERE role = 'customer' AND file_size IS NOT NULL;

-- Enforce quotas in the same transaction as the write, including simultaneous requests.
CREATE TRIGGER support_case_quota BEFORE INSERT ON support_cases
WHEN NEW.last_role = 'customer' AND (
  SELECT count(*) FROM support_cases
  WHERE owner_id = NEW.owner_id AND created_at > NEW.created_at - 86400000
) >= 30
BEGIN
  SELECT RAISE(ABORT, 'support_case_quota');
END;

CREATE TRIGGER support_upload_quota BEFORE INSERT ON support_messages
WHEN NEW.role = 'customer' AND NEW.file_size IS NOT NULL AND NEW.file_size + (
  SELECT coalesce(sum(m.file_size), 0) FROM support_messages m
  JOIN support_cases c ON m.case_id = c.id
  WHERE c.owner_id = (SELECT owner_id FROM support_cases WHERE id = NEW.case_id)
    AND m.role = 'customer' AND m.file_size IS NOT NULL
    AND m.created_at > NEW.created_at - 86400000
) > 52428800
BEGIN
  SELECT RAISE(ABORT, 'support_upload_quota');
END;
