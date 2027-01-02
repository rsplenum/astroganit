-- An astrologer's month of reports on his own letterhead. Known by the hash of a secret that only his browser holds; nothing of him or his clients is stored.
CREATE TABLE passes (
  id TEXT PRIMARY KEY,
  created INTEGER NOT NULL, paid_at INTEGER, ends INTEGER, left_ INTEGER NOT NULL DEFAULT 0,
  order_id TEXT NOT NULL UNIQUE, payment_id TEXT, paise INTEGER NOT NULL
);
