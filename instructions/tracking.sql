CREATE TABLE IF NOT EXISTS tqh_views (
  id TEXT PRIMARY KEY, landing TEXT NOT NULL, source TEXT NOT NULL,
  created_at INTEGER NOT NULL DEFAULT (unixepoch())
);
CREATE TABLE IF NOT EXISTS tqh_choices (
  view_id TEXT NOT NULL, playlist TEXT NOT NULL, variant TEXT NOT NULL,
  platform TEXT NOT NULL, PRIMARY KEY(view_id, playlist, variant, platform)
);
