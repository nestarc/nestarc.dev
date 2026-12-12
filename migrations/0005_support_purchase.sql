-- No support codes, portal keys, Paddle IDs or entitlement snapshots in D1.
CREATE TABLE support_purchases (
  case_id TEXT PRIMARY KEY NOT NULL REFERENCES support_cases(id) ON DELETE CASCADE,
  reference TEXT NOT NULL CHECK (
    length(reference) = 47 AND substr(reference, 1, 4) = 'ocr_' AND
    substr(reference, 5) NOT GLOB '*[^a-zA-Z0-9_-]*'
  )
);

CREATE INDEX support_purchases_reference ON support_purchases(reference);

-- An insert and its audit record always commit together. Only owners can link.
CREATE TRIGGER support_purchase_linked AFTER INSERT ON support_purchases
BEGIN
  INSERT INTO support_audit_events (case_id, actor_id, action, created_at)
    SELECT id, owner_id, 'purchase_link', unixepoch() * 1000
    FROM support_cases WHERE id = NEW.case_id;
END;
