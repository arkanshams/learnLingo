import type { Group, Progress, Session, Word } from '@learn-lingo/shared'
import Dexie, { type Table } from 'dexie'

export interface Star { groupId: string }
export interface Setting { key: string; value: unknown }

/**
 * Two kinds of tables. Content (sessions, groups, words, meta) is a copy of the server's
 * and sync may replace it at any time. Progress, stars and settings exist only on this
 * phone: sync never touches them, and no upgrade below may clear them.
 */
export class LingoDb extends Dexie {
  sessions!: Table<Session, string>
  groups!: Table<Group, string>
  words!: Table<Word, string>
  meta!: Table<Setting, string>
  progress!: Table<Progress, string>
  stars!: Table<Star, string>
  settings!: Table<Setting, string>

  constructor(name = 'learn-lingo') {
    super(name)
    // Append only: to change the shape, add version(2) with an upgrade that keeps the rows.
    this.version(1).stores({
      sessions: 'id', groups: 'id', words: 'id', meta: 'key',
      progress: 'wordId', stars: 'groupId', settings: 'key',
    })
  }
}

export const db = new LingoDb()
