CREATE TABLE support_sessions (
  digest TEXT PRIMARY KEY,
  github_id TEXT NOT NULL,
  login TEXT NOT NULL,
  expires_at INTEGER NOT NULL
);
CREATE INDEX support_sessions_expiry ON support_sessions(expires_at);

CREATE TABLE support_write_limits (
  github_id TEXT PRIMARY KEY,
  window INTEGER NOT NULL,
  requests INTEGER NOT NULL
);
