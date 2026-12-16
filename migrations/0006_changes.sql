-- Each day has a version that goes up every time it is written, so two devices changing the same day can't overwrite each other.
ALTER TABLE days ADD COLUMN version INTEGER NOT NULL DEFAULT 0;
-- Ids of changes already applied, so a change sent twice (a flaky connection) is applied once. Rows older than a week are cleaned up.
CREATE TABLE applied_changes (
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  id TEXT NOT NULL,
  at INTEGER NOT NULL,
  PRIMARY KEY (user_id, id)
);
CREATE INDEX applied_changes_at ON applied_changes(at);
