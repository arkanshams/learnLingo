export interface Session {
  id: string
  number: number
  title: string | null
  /** Gregorian ISO date (YYYY-MM-DD); shown to people in the Jalali calendar. */
  date: string
  /** Index into the session palette. Stored, so a session never changes color. */
  color: number
}

export interface Group {
  id: string
  sessionId: string
  meaningFa: string
  position: number
}

export interface Word {
  id: string
  groupId: string
  text: string
  phonetic: string | null
  /** The server can stream a recording for this word. */
  hasAudio: boolean
  position: number
}

/** Everything that changed after the version the phone already has. */
export interface SyncResponse {
  version: number
  /** Identifies the database. If it changes, version numbers no longer compare. */
  epoch: string
  /** The phone must drop its content first (never its progress) and take this as a full copy. */
  reset: boolean
  sessions: Session[]
  groups: Group[]
  words: Word[]
  deleted: { sessions: string[]; groups: string[]; words: string[] }
}

export const PALETTE_SIZE = 8

export interface SessionInput { number: number; title: string | null; date: string }

/** One reviewed line of a bulk import. */
export type ImportItem =
  | {
      action: 'create'
      words: string[]
      meaningFa: string
      /** Existing groups with a word in common that the admin chose to keep apart. */
      separateFrom: string[]
    }
  | { action: 'merge'; groupId: string; words: string[]; meaningFa: string }

export interface ImportRequest {
  session: { id: string } | { create: SessionInput }
  items: ImportItem[]
}

export interface GroupUpdate {
  sessionId: string
  meaningFa: string
  /** Words with an id keep their identity, and so every learner's progress. */
  words: { id?: string; text: string }[]
}
