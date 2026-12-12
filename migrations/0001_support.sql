CREATE TABLE support_cases (
  id TEXT PRIMARY KEY NOT NULL,
  owner_id TEXT NOT NULL,
  author TEXT NOT NULL,
  subject TEXT NOT NULL CHECK (length(subject) BETWEEN 1 AND 120),
  product TEXT NOT NULL CHECK (length(product) BETWEEN 1 AND 64),
  category TEXT NOT NULL CHECK (category IN ('purchase', 'technical', 'license', 'other')),
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'closed')),
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  last_role TEXT NOT NULL CHECK (last_role IN ('customer', 'admin'))
);

CREATE INDEX support_cases_owner ON support_cases(owner_id, status, updated_at DESC, id DESC);
CREATE INDEX support_cases_queue ON support_cases(status, updated_at DESC, id DESC);

CREATE TABLE support_messages (
  seq INTEGER PRIMARY KEY,
  id TEXT NOT NULL UNIQUE,
  case_id TEXT NOT NULL REFERENCES support_cases(id),
  author TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('customer', 'admin')),
  body TEXT NOT NULL CHECK (length(body) BETWEEN 1 AND 5000),
  created_at INTEGER NOT NULL,
  file_name TEXT,
  file_size INTEGER,
  CHECK ((file_name IS NULL AND file_size IS NULL) OR
         (file_name IS NOT NULL AND file_size IS NOT NULL AND file_size BETWEEN 1 AND 5242880))
);

CREATE INDEX support_messages_thread ON support_messages(case_id, seq);

-- The list preview and the message are committed together, including on replies.
CREATE TRIGGER support_message_added AFTER INSERT ON support_messages
BEGIN
  UPDATE support_cases
    SET updated_at = max(updated_at, NEW.created_at), last_role = NEW.role
    WHERE id = NEW.case_id;
END;
