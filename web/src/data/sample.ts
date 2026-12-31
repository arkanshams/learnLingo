import { addDays, localDay, type Group, type Progress, type Session, type Word } from '@learn-lingo/shared'

// Sample content for the design preview. The real words come from the server later.
type Row = [meaning: string, ...words: [text: string, phonetic: string | null][]]

const lessons: { title: string | null; daysAgo: number; rows: Row[] }[] = [
  {
    title: 'اندازه و سرعت', daysAgo: 23,
    rows: [
      ['بزرگ', ['big', '/bɪɡ/'], ['large', '/lɑːdʒ/'], ['huge', '/hjuːdʒ/']],
      ['کوچک', ['small', '/smɔːl/'], ['little', '/ˈlɪtl/'], ['tiny', '/ˈtaɪni/']],
      ['سریع', ['fast', '/fɑːst/'], ['quick', '/kwɪk/'], ['rapid', '/ˈræpɪd/']],
    ],
  },
  {
    title: 'حال و احساس', daysAgo: 16,
    rows: [
      ['خوشحال', ['happy', '/ˈhæpi/'], ['glad', '/ɡlæd/'], ['cheerful', '/ˈtʃɪəfl/']],
      ['عصبانی', ['angry', '/ˈæŋɡri/'], ['mad', '/mæd/'], ['furious', '/ˈfjʊəriəs/']],
      ['خسته', ['tired', '/ˈtaɪəd/'], ['exhausted', '/ɪɡˈzɔːstɪd/'], ['worn out', null]],
    ],
  },
  {
    title: null, daysAgo: 9,
    rows: [
      ['تسلیم شدن، رها کردن', ['give up', null], ['quit', '/kwɪt/']],
      ['شروع کردن', ['begin', '/bɪˈɡɪn/'], ['start', '/stɑːt/'], ['kick off', null]],
      ['مراقبت کردن از', ['look after', null], ['take care of', null]],
    ],
  },
  {
    title: 'آدم‌ها', daysAgo: 2,
    rows: [
      ['باهوش', ['smart', '/smɑːt/'], ['clever', '/ˈklevə/'], ['bright', '/braɪt/'], ['intelligent', '/ɪnˈtelɪdʒənt/']],
      ['شجاع', ['brave', '/breɪv/'], ['courageous', '/kəˈreɪdʒəs/'], ['fearless', '/ˈfɪələs/']],
      ['مهربان', ['kind', '/kaɪnd/'], ['gentle', '/ˈdʒentl/']],
    ],
  },
]

const today = localDay()
export const sessions: Session[] = []
export const groups: Group[] = []
export const words: Word[] = []

lessons.forEach((lesson, si) => {
  const sessionId = `s${si + 1}`
  sessions.push({ id: sessionId, number: si + 1, title: lesson.title, date: addDays(today, -lesson.daysAgo), color: si })
  lesson.rows.forEach(([meaningFa, ...list], gi) => {
    const groupId = `${sessionId}-g${gi + 1}`
    groups.push({ id: groupId, sessionId, meaningFa, position: gi })
    list.forEach(([text, phonetic], wi) =>
      words.push({ id: `${groupId}-w${wi + 1}`, groupId, text, phonetic, position: wi }))
  })
})

/** Pretend the learner has been practicing: older sessions sit in higher boxes. */
export const progress: Progress[] = words.flatMap((w, i): Progress[] => {
  const s = Number(w.id[1])
  if (s === 4) return []
  const box = (s === 1 ? 3 + (i % 3) : s === 2 ? 2 + (i % 3) : 1 + (i % 2)) as Progress['box']
  return [{
    wordId: w.id, box, due: addDays(today, i % 4 === 0 ? 0 : 1 + (i % 5)),
    firstSeen: addDays(today, -10), hard: i % 7 === 3, streak: 1,
  }]
})
