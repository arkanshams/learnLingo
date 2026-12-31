import {
  cleanEn, cleanFa, lineIssues, PALETTE_SIZE, wordKey,
  type Group, type GroupUpdate, type ImportRequest, type Session, type SessionInput, type SyncResponse, type Word,
} from '@learn-lingo/shared'
import { randomUUID } from 'node:crypto'
import type { Db } from './db.ts'

export class ContentError extends Error {
  constructor(readonly status: 400 | 404 | 409, readonly code: string, readonly detail?: unknown) {
    super(code)
  }
}

/** What each import line would collide with, so the admin can decide. */
export interface Conflict { item: number; groupIds: string[] }

export class Content {
  constructor(private readonly db: Db) {}

  /** Runs one change under one new version number. */
  private write<T>(fn: (rev: number) => T): T {
    return this.db.transaction(() => {
      const rev = this.db.prepare(
        "UPDATE meta SET value = CAST(value AS INTEGER) + 1 WHERE key = 'rev' RETURNING CAST(value AS INTEGER)",
      ).pluck().get() as number
      return fn(rev)
    }).immediate()
  }

  private meta(key: string): string {
    return this.db.prepare('SELECT value FROM meta WHERE key = ?').pluck().get(key) as string
  }

  sync(since: number, epoch: string | null): SyncResponse {
    return this.db.transaction((): SyncResponse => {
      const version = Number(this.meta('rev'))
      const current = this.meta('epoch')
      const reset = epoch !== current || since > version || since <= 0
      const from = reset ? 0 : since
      const live = <T>(sql: string) => this.db.prepare(`${sql} WHERE rev > ? AND deleted = 0`).all(from) as T[]
      const gone = (table: string) => reset ? []
        : this.db.prepare(`SELECT id FROM ${table} WHERE rev > ? AND deleted = 1`).pluck().all(from) as string[]
      return {
        version, epoch: current, reset,
        sessions: live<Session>('SELECT id, number, title, date, color FROM sessions'),
        groups: live<Group>('SELECT id, session_id AS sessionId, meaning_fa AS meaningFa, position FROM groups'),
        words: live<Omit<Word, 'hasAudio'> & { hasAudio: number }>(
          'SELECT id, group_id AS groupId, text, phonetic, audio_url IS NOT NULL AS hasAudio, position FROM words',
        ).map((w) => ({ ...w, hasAudio: w.hasAudio === 1 })),
        deleted: { sessions: gone('sessions'), groups: gone('groups'), words: gone('words') },
      }
    })()
  }

  private checkNumber(number: number, exceptId = ''): void {
    const taken = this.db.prepare('SELECT 1 FROM sessions WHERE number = ? AND deleted = 0 AND id <> ?').get(number, exceptId)
    if (taken) throw new ContentError(409, 'session-number-taken')
  }

  private requireLive(table: 'sessions' | 'groups', id: string): void {
    if (!this.db.prepare(`SELECT 1 FROM ${table} WHERE id = ? AND deleted = 0`).get(id)) {
      throw new ContentError(404, table === 'sessions' ? 'session-not-found' : 'group-not-found')
    }
  }

  private insertSession(input: SessionInput, rev: number): string {
    this.checkNumber(input.number)
    const id = randomUUID()
    const color = (this.db.prepare('SELECT count(*) FROM sessions').pluck().get() as number) % PALETTE_SIZE
    this.db.prepare('INSERT INTO sessions (id, number, title, date, color, rev) VALUES (?, ?, ?, ?, ?, ?)')
      .run(id, input.number, cleanFa(input.title ?? '') || null, input.date, color, rev)
    return id
  }

  createSession(input: SessionInput): string {
    return this.write((rev) => this.insertSession(input, rev))
  }

  updateSession(id: string, input: SessionInput): void {
    this.write((rev) => {
      this.requireLive('sessions', id)
      this.checkNumber(input.number, id)
      this.db.prepare('UPDATE sessions SET number = ?, title = ?, date = ?, rev = ? WHERE id = ?')
        .run(input.number, cleanFa(input.title ?? '') || null, input.date, rev, id)
    })
  }

  deleteSession(id: string): void {
    this.write((rev) => {
      this.requireLive('sessions', id)
      this.db.prepare('UPDATE words SET deleted = 1, rev = @rev WHERE deleted = 0 AND group_id IN (SELECT id FROM groups WHERE session_id = @id)').run({ rev, id })
      this.db.prepare('UPDATE groups SET deleted = 1, rev = ? WHERE deleted = 0 AND session_id = ?').run(rev, id)
      this.db.prepare('UPDATE sessions SET deleted = 1, rev = ? WHERE id = ?').run(rev, id)
    })
  }

  /** Adds a word unless the group has it. A word deleted earlier comes back with its old id. */
  private addWord(groupId: string, text: string, position: number, rev: number): void {
    const key = wordKey(text)
    const old = this.db.prepare(
      'SELECT id, deleted FROM words WHERE group_id = ? AND text_norm = ? ORDER BY deleted, rev DESC LIMIT 1',
    ).get(groupId, key) as { id: string; deleted: number } | undefined
    if (old?.deleted === 0) return
    if (old) {
      this.db.prepare('UPDATE words SET deleted = 0, text = ?, position = ?, rev = ? WHERE id = ?').run(text, position, rev, old.id)
      return
    }
    this.db.prepare('INSERT INTO words (id, group_id, text, text_norm, position, rev) VALUES (?, ?, ?, ?, ?, ?)')
      .run(randomUUID(), groupId, text, key, position, rev)
  }

  private readonly nextPosition = (table: 'groups' | 'words', parent: string, id: string) =>
    this.db.prepare(`SELECT coalesce(max(position), -1) + 1 FROM ${table} WHERE ${parent} = ? AND deleted = 0`).pluck().get(id) as number

  /** All lines are saved, or none. */
  importGroups(req: ImportRequest): { sessionId: string } {
    const items = req.items.map((item) => {
      const clean = { ...item, words: item.words.map(cleanEn), meaningFa: cleanFa(item.meaningFa) }
      if (lineIssues(clean).length || clean.words.some((w) => !w)) throw new ContentError(400, 'incomplete-line')
      return clean
    })
    return this.write((rev) => {
      const conflicts: Conflict[] = []
      const find = this.db.prepare(
        'SELECT DISTINCT w.group_id FROM words w JOIN groups g ON g.id = w.group_id WHERE w.text_norm = ? AND w.deleted = 0 AND g.deleted = 0',
      ).pluck()
      items.forEach((item, i) => {
        if (item.action === 'merge') return this.requireLive('groups', item.groupId)
        const hits = new Set(item.words.flatMap((w) => find.all(wordKey(w)) as string[]))
        const undecided = [...hits].filter((id) => !item.separateFrom.includes(id))
        if (undecided.length) conflicts.push({ item: i, groupIds: undecided })
      })
      if (conflicts.length) throw new ContentError(409, 'already-exists', conflicts)

      let sessionId: string
      if ('id' in req.session) {
        sessionId = req.session.id
        this.requireLive('sessions', sessionId)
      } else sessionId = this.insertSession(req.session.create, rev)

      let position = this.nextPosition('groups', 'session_id', sessionId)
      for (const item of items) {
        let groupId: string
        if (item.action === 'merge') {
          groupId = item.groupId
          this.db.prepare('UPDATE groups SET meaning_fa = ?, rev = ? WHERE id = ?').run(item.meaningFa, rev, groupId)
        } else {
          groupId = randomUUID()
          this.db.prepare('INSERT INTO groups (id, session_id, meaning_fa, position, rev) VALUES (?, ?, ?, ?, ?)')
            .run(groupId, sessionId, item.meaningFa, position++, rev)
        }
        let at = this.nextPosition('words', 'group_id', groupId)
        for (const word of item.words) this.addWord(groupId, word, at++, rev)
      }
      return { sessionId }
    })
  }

  updateGroup(id: string, input: GroupUpdate): void {
    const meaningFa = cleanFa(input.meaningFa)
    const words = input.words.map((w) => ({ id: w.id, text: cleanEn(w.text) }))
    if (lineIssues({ words: words.map((w) => w.text), meaningFa }).length || words.some((w) => !w.text)) {
      throw new ContentError(400, 'incomplete-line')
    }
    if (new Set(words.map((w) => wordKey(w.text))).size !== words.length) throw new ContentError(400, 'repeated-word')

    this.write((rev) => {
      this.requireLive('groups', id)
      this.requireLive('sessions', input.sessionId)
      const group = this.db.prepare('SELECT session_id AS sessionId, position FROM groups WHERE id = ?').get(id) as { sessionId: string; position: number }
      const position = group.sessionId === input.sessionId ? group.position : this.nextPosition('groups', 'session_id', input.sessionId)
      this.db.prepare('UPDATE groups SET session_id = ?, meaning_fa = ?, position = ?, rev = ? WHERE id = ?')
        .run(input.sessionId, meaningFa, position, rev, id)

      const existing = new Map((this.db.prepare('SELECT id, text, text_norm AS norm, position FROM words WHERE group_id = ? AND deleted = 0')
        .all(id) as { id: string; text: string; norm: string; position: number }[]).map((w) => [w.id, w]))
      const kept = new Set(words.map((w) => w.id).filter((x) => x !== undefined))
      for (const wordId of kept) if (!existing.has(wordId)) throw new ContentError(409, 'word-changed-elsewhere')
      for (const wordId of existing.keys()) {
        if (!kept.has(wordId)) this.db.prepare('UPDATE words SET deleted = 1, rev = ? WHERE id = ?').run(rev, wordId)
      }
      words.forEach((w, at) => {
        const old = w.id === undefined ? undefined : existing.get(w.id)!
        if (!old) return this.addWord(id, w.text, at, rev)
        if (old.text === w.text && old.position === at) return
        const key = wordKey(w.text)
        this.db.prepare('UPDATE words SET text = ?, text_norm = ?, position = ?, rev = ? WHERE id = ?').run(w.text, key, at, rev, old.id)
        // Another spelling needs another pronunciation; the id, and so the progress, stays.
        if (key !== old.norm) {
          this.db.prepare("UPDATE words SET phonetic = NULL, audio_url = NULL, audio_source = NULL, lookup_status = 'pending', lookup_attempts = 0, next_lookup_at = 0 WHERE id = ?").run(old.id)
        }
      })
    })
  }

  deleteGroup(id: string): void {
    this.write((rev) => {
      this.requireLive('groups', id)
      this.db.prepare('UPDATE words SET deleted = 1, rev = ? WHERE deleted = 0 AND group_id = ?').run(rev, id)
      this.db.prepare('UPDATE groups SET deleted = 1, rev = ? WHERE id = ?').run(rev, id)
    })
  }

  audioUrl(wordId: string): string | null {
    return (this.db.prepare('SELECT audio_url FROM words WHERE id = ? AND deleted = 0').pluck().get(wordId) as string | null | undefined) ?? null
  }

  nextLookup(now: number): { id: string; norm: string; attempts: number } | undefined {
    return this.db.prepare(
      `SELECT id, text_norm AS norm, lookup_attempts AS attempts FROM words
       WHERE lookup_status IN ('pending', 'retry') AND deleted = 0 AND next_lookup_at <= ?
       ORDER BY next_lookup_at, rev LIMIT 1`,
    ).get(now) as { id: string; norm: string; attempts: number } | undefined
  }

  /** Stores a finding for every word spelled this way, so each spelling is looked up once. */
  saveLookup(norm: string, r: { status: 'done' | 'none' | 'retry'; phonetic: string | null; audioUrl: string | null; audioSource: string | null; attempts: number; nextAt: number }): void {
    const changed = this.db.prepare(
      'SELECT 1 FROM words WHERE text_norm = ? AND deleted = 0 AND (phonetic IS NOT coalesce(?, phonetic) OR audio_url IS NOT coalesce(?, audio_url))',
    ).get(norm, r.phonetic, r.audioUrl)
    const save = (rev: number | null) => this.db.prepare(
      `UPDATE words SET phonetic = coalesce(@phonetic, phonetic), audio_url = coalesce(@audioUrl, audio_url),
         audio_source = coalesce(@audioSource, audio_source), lookup_status = @status, lookup_attempts = @attempts,
         next_lookup_at = @nextAt, rev = coalesce(@rev, rev)
       WHERE text_norm = @norm AND lookup_status IN ('pending', 'retry')`,
    ).run({ ...r, norm, rev })
    // Phones only need a new version when there is something new to show.
    if (changed) this.write(save)
    else save(null)
  }
}
