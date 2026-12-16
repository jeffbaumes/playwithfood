-- Foods and saved meals people make can be shared: anyone signed in can find them in search and add them to their own meals.
-- New ones are shared unless kept private. Ones made before this stay private, since they were made expecting that.
ALTER TABLE custom_foods ADD COLUMN shared INTEGER NOT NULL DEFAULT 0;
ALTER TABLE saved ADD COLUMN shared INTEGER NOT NULL DEFAULT 0;
CREATE INDEX IF NOT EXISTS custom_foods_shared ON custom_foods (shared, updated_at);
CREATE INDEX IF NOT EXISTS saved_shared ON saved (shared, created_at);
