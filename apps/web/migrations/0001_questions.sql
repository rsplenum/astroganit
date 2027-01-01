-- A question is known by the hash of the secret in the asker's link; the secret itself is never stored.
CREATE TABLE questions (
  id TEXT PRIMARY KEY,
  status TEXT NOT NULL CHECK (status IN ('new', 'paid', 'answered', 'refunding', 'refunded')),
  created INTEGER NOT NULL, paid_at INTEGER, closed_at INTEGER,
  topic TEXT NOT NULL, question TEXT NOT NULL, birth TEXT NOT NULL, person TEXT NOT NULL,
  order_id TEXT NOT NULL UNIQUE, payment_id TEXT, refund_id TEXT, paise INTEGER NOT NULL,
  answer TEXT, refusal TEXT, helped INTEGER
);
CREATE INDEX by_status ON questions (status, paid_at);
CREATE INDEX by_person ON questions (person, paid_at);
CREATE TABLE voices (id TEXT PRIMARY KEY REFERENCES questions (id) ON DELETE CASCADE, type TEXT NOT NULL, bytes BLOB NOT NULL);
