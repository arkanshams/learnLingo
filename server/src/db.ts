import Database from 'better-sqlite3'
import { randomUUID } from 'node:crypto'

export type Db = Database.Database

/**
 * Append only: never edit a migration that has shipped. Each one runs in its own
 * transaction together with its bookkeeping row, so a failure leaves nothing half done.
 */
export const migrations: string[] = [
  `
  CREATE TABLE meta (key TEXT PRIMARY KEY, value TEXT NOT NULL) STRICT;

  CREATE TABLE sessions (
    id TEXT PRIMARY KEY,
    number INTEGER NOT NULL,
    title TEXT,
    date TEXT NOT NULL,
    color INTEGER NOT NULL,
    rev INTEGER NOT NULL,
    deleted INTEGER NOT NULL DEFAULT 0
  ) STRICT;
  CREATE UNIQUE INDEX sessions_number ON sessions (number) WHERE deleted = 0;
  CREATE INDEX sessions_rev ON sessions (rev);

  CREATE TABLE groups (
    id TEXT PRIMARY KEY,
    session_id TEXT NOT NULL REFERENCES sessions (id),
    meaning_fa TEXT NOT NULL,
    position INTEGER NOT NULL,
    rev INTEGER NOT NULL,
    deleted INTEGER NOT NULL DEFAULT 0
  ) STRICT;
  CREATE INDEX groups_session ON groups (session_id);
  CREATE INDEX groups_rev ON groups (rev);

  CREATE TABLE words (
    id TEXT PRIMARY KEY,
    group_id TEXT NOT NULL REFERENCES groups (id),
    text TEXT NOT NULL,
    text_norm TEXT NOT NULL,
    position INTEGER NOT NULL,
    phonetic TEXT,
    audio_url TEXT,
    audio_source TEXT,
    lookup_status TEXT NOT NULL DEFAULT 'pending' CHECK (lookup_status IN ('pending', 'retry', 'done', 'none')),
    lookup_attempts INTEGER NOT NULL DEFAULT 0,
    next_lookup_at INTEGER NOT NULL DEFAULT 0,
    rev INTEGER NOT NULL,
    deleted INTEGER NOT NULL DEFAULT 0
  ) STRICT;
  CREATE INDEX words_group ON words (group_id);
  CREATE INDEX words_norm ON words (text_norm);
  CREATE INDEX words_rev ON words (rev);
  CREATE INDEX words_lookup ON words (next_lookup_at) WHERE lookup_status IN ('pending', 'retry') AND deleted = 0;

  CREATE TABLE admin_sessions (token_hash TEXT PRIMARY KEY, expires_at INTEGER NOT NULL) STRICT;
  `,
]

export function migrate(db: Db, list: readonly string[] = migrations): void {
  db.exec('CREATE TABLE IF NOT EXISTS schema_migrations (version INTEGER PRIMARY KEY, applied_at TEXT NOT NULL) STRICT')
  const current = db.prepare('SELECT coalesce(max(version), 0) FROM schema_migrations').pluck().get() as number
  if (current > list.length) throw new Error(`Database is at version ${current}, newer than this app (${list.length})`)
  list.slice(current).forEach((sql, i) => {
    db.transaction(() => {
      db.exec(sql)
      db.prepare('INSERT INTO schema_migrations VALUES (?, ?)').run(current + i + 1, new Date().toISOString())
    }).immediate()
  })
}

export function openDb(path: string): Db {
  const db = new Database(path)
  db.pragma('journal_mode = WAL')
  db.pragma('foreign_keys = ON')
  db.pragma('busy_timeout = 5000')
  migrate(db)
  db.prepare("INSERT OR IGNORE INTO meta VALUES ('rev', '0'), ('epoch', ?)").run(randomUUID())
  return db
}
