-- Changes to the shared food catalog and pixel art, made through the admin API instead of a redeploy.
-- Rows sit on top of the built-in catalog in public/sprites.js: they add, change or hide foods and add or redraw sprites.
ALTER TABLE users ADD COLUMN is_admin INTEGER NOT NULL DEFAULT 0;
CREATE TABLE catalog_foods (
  id TEXT PRIMARY KEY,
  data TEXT NOT NULL,
  updated_at INTEGER NOT NULL
);
CREATE TABLE catalog_sprites (
  name TEXT PRIMARY KEY,
  grid TEXT NOT NULL,
  updated_at INTEGER NOT NULL
);
