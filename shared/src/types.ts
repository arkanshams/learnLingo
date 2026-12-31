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
  position: number
}
