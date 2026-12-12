-- An opted-out guest retains only a case-specific keyed verifier, never the address.
ALTER TABLE support_cases ADD COLUMN guest_deletion_key TEXT;
CREATE UNIQUE INDEX support_guest_deletion_key ON support_cases(guest_deletion_key)
  WHERE guest_deletion_key IS NOT NULL;

-- Use the existing encrypted, expiring confirmation queue. These links cannot create cases.
ALTER TABLE support_mail_intake ADD COLUMN deletion_case_id TEXT REFERENCES support_cases(id) ON DELETE CASCADE;
CREATE UNIQUE INDEX support_guest_challenge ON support_mail_intake(deletion_case_id)
  WHERE deletion_case_id IS NOT NULL;

CREATE TRIGGER support_guest_approval AFTER UPDATE OF deletion_approved_at ON support_cases
WHEN NEW.deletion_approved_at IS NOT NULL
BEGIN
  DELETE FROM support_mail_intake WHERE deletion_case_id = NEW.id;
  UPDATE support_cases SET guest_deletion_key = NULL WHERE id = NEW.id;
END;

CREATE TRIGGER support_guest_contact_removed AFTER DELETE ON support_mail_contacts
BEGIN
  DELETE FROM support_mail_intake WHERE deletion_case_id = OLD.case_id;
END;
