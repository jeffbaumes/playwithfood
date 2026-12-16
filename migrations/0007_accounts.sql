-- Account safety: a password-hash strength per person, follower approval and blocking, and a count of attempts per address.

-- How many PBKDF2 rounds made this person's hash. Old hashes used 25000; they keep working and are redone stronger at the next sign-in.
ALTER TABLE users ADD COLUMN pw_iter INTEGER NOT NULL DEFAULT 25000;

-- A follow is 'ok' (they see your meals as your sharing setting allows) or 'pending' (waiting for your approval, if you ask for that).
ALTER TABLE follows ADD COLUMN status TEXT NOT NULL DEFAULT 'ok';

-- People you've blocked: they can't follow you or see your meals.
CREATE TABLE blocks (
  user_id INTEGER NOT NULL,
  blocked_id INTEGER NOT NULL,
  created_at INTEGER NOT NULL,
  PRIMARY KEY (user_id, blocked_id)
);
CREATE INDEX blocks_blocked ON blocks(blocked_id);

-- Sign-up and sign-in attempts, counted per address (a hash of it) per time window, so guessing is slow.
CREATE TABLE auth_attempts (
  key TEXT PRIMARY KEY,
  count INTEGER NOT NULL,
  start INTEGER NOT NULL
);
CREATE INDEX auth_attempts_start ON auth_attempts(start);
