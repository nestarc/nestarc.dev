ALTER TABLE support_cases ADD COLUMN closed_at INTEGER;
ALTER TABLE support_cases ADD COLUMN deletion_requested_at INTEGER;
ALTER TABLE support_cases ADD COLUMN deletion_approved_at INTEGER
  CHECK (deletion_approved_at IS NULL OR deletion_requested_at IS NOT NULL);
UPDATE support_cases SET closed_at = updated_at WHERE status = 'closed';

CREATE INDEX support_cases_closure ON support_cases(closed_at) WHERE status = 'closed';
CREATE INDEX support_cases_deletion ON support_cases(deletion_approved_at) WHERE deletion_approved_at IS NOT NULL;
CREATE INDEX support_write_limits_window ON support_write_limits(window);

CREATE TABLE support_retention_runs (
  slot INTEGER PRIMARY KEY CHECK (slot = 1),
  completed_at INTEGER NOT NULL,
  dry_run INTEGER NOT NULL CHECK (dry_run IN (0, 1))
);

CREATE TRIGGER support_case_status_changed AFTER UPDATE OF status ON support_cases
WHEN NEW.status <> OLD.status
BEGIN
  UPDATE support_cases SET closed_at = CASE WHEN NEW.status = 'closed' THEN NEW.updated_at END
    WHERE id = NEW.id;
END;

CREATE TABLE support_audit_events (
  id INTEGER PRIMARY KEY,
  case_id TEXT NOT NULL REFERENCES support_cases(id) ON DELETE CASCADE,
  actor_id TEXT NOT NULL,
  action TEXT NOT NULL CHECK (action IN ('create', 'reply', 'file_download', 'status_closed',
    'status_open', 'purchase_link', 'deletion_request', 'deletion_cancel', 'deletion_approve')),
  created_at INTEGER NOT NULL
);
CREATE INDEX support_audit_case ON support_audit_events(case_id, id);

-- Only opaque R2 key components. These must survive deletion of the parent case
-- until the bucket acknowledges removal, including after an interrupted run.
CREATE TABLE support_file_deletions (
  message_id TEXT PRIMARY KEY NOT NULL,
  case_id TEXT NOT NULL
);
CREATE TRIGGER support_file_detached AFTER UPDATE OF file_name ON support_messages
WHEN OLD.file_name IS NOT NULL AND NEW.file_name IS NULL
BEGIN
  INSERT INTO support_file_deletions(message_id, case_id) VALUES (OLD.id, OLD.case_id);
END;

-- The original messages FK does not cascade. Leave any still-attached rows
-- in place so it also prevents a case purge from skipping the R2 queue.
CREATE TRIGGER support_case_purged BEFORE DELETE ON support_cases
BEGIN
  DELETE FROM support_messages WHERE case_id = OLD.id AND file_name IS NULL;
END;
