import { QuizBuilder, spelledRight, type Question, type Session } from '@learn-lingo/shared'
import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'wouter'
import { Confetti } from '../components/Confetti.tsx'
import { CheckIcon, SpeakerIcon } from '../components/Icons.tsx'
import { Mascot } from '../components/Mascot.tsx'
import { Speaker } from '../components/Speaker.tsx'
import { Stage, type Reaction } from '../components/Stage.tsx'
import { fa } from '../lib/fa.ts'
import { reallyOnline } from '../lib/online.ts'
import { playOrTell } from '../lib/speak.ts'
import { toast } from '../lib/toast.ts'
import { saveAnswer, sessionName, useStore } from '../store.tsx'

interface Answer { question: Question; given: string; correct: boolean }

export function Quiz({ onPlaying }: { onPlaying(on: boolean): void }) {
  const { library } = useStore()
  const [chosen, setChosen] = useState<ReadonlySet<string>>(() => new Set(library.sessions.map((s) => s.id)))
  const [round, setRound] = useState<{ builder: QuizBuilder; questions: Question[]; n: number } | null>(null)
  const [answers, setAnswers] = useState<Answer[] | null>(null)
  const [busy, setBusy] = useState(false)
  useEffect(() => { onPlaying(round !== null); return () => onPlaying(false) }, [round, onPlaying])

  const start = async () => {
    setBusy(true)
    const listening = await reallyOnline()
    const builder = new QuizBuilder(library.groups.map((g) => g.group), library.groups.flatMap((g) => g.words))
    const questions = builder.build(chosen, { listening })
    setBusy(false)
    if (!questions.length) return toast('برای آزمون، چند گروه کلمه‌ی دیگه لازم داریم')
    setAnswers(null)
    setRound((r) => ({ builder, questions, n: (r?.n ?? 0) + 1 }))
  }

  if (round && answers) return <Result answers={answers} busy={busy} onAgain={() => void start()} onClose={() => { setRound(null); setAnswers(null) }} />
  if (round) return <Play key={round.n} {...round} onDone={setAnswers} onClose={() => setRound(null)} />
  return <Setup sessions={library.sessions.filter((s) => library.groups.some((g) => g.session === s))} {...{ chosen, setChosen, busy }} onStart={() => void start()} />
}

function Setup({ sessions, chosen, setChosen, busy, onStart }: {
  sessions: Session[]; chosen: ReadonlySet<string>; setChosen(s: ReadonlySet<string>): void; busy: boolean; onStart(): void
}) {
  const picked = sessions.filter((s) => chosen.has(s.id))
  const all = picked.length === sessions.length
  if (!sessions.length) {
    return (
      <main className="flex min-h-dvh flex-col items-center justify-center px-5 pb-28 text-center">
        <Mascot mood="sleep" className="w-48" />
        <h1 className="mt-6 text-2xl font-black">آزمون منتظر کلمه‌هاست</h1>
        <p className="mt-1 text-muted">بعد از اولین جلسه سر بزن.</p>
      </main>
    )
  }
  return (
    <main className="flex min-h-dvh flex-col px-5 pt-[max(1.5rem,env(safe-area-inset-top))] pb-20">
      <h1 className="text-3xl font-black">آزمون کوتاه</h1>
      <p className="mt-1 text-muted">حداکثر ۱۰ سوال: مترادف، معنی و شنیدن.</p>
      <div className="mt-7 flex items-center justify-between">
        <h2 className="text-xl font-extrabold">از کدوم جلسه‌ها؟</h2>
        <button type="button" onClick={() => setChosen(new Set(all ? [] : sessions.map((s) => s.id)))}
          className="min-h-12 rounded-full px-3 font-bold underline underline-offset-4">{all ? 'هیچ‌کدوم' : 'همه'}</button>
      </div>
      <div className="mt-2 mb-4 grid gap-2.5">
        {sessions.map((s) => {
          const on = chosen.has(s.id)
          return (
            <button key={s.id} type="button" role="checkbox" aria-checked={on} data-tone={s.color}
              onClick={() => { const next = new Set(chosen); if (!next.delete(s.id)) next.add(s.id); setChosen(next) }}
              className={`flex min-h-16 items-center gap-4 rounded-full px-3 text-right transition-transform active:scale-[.97] ${on ? 'bg-tone text-aubergine' : 'bg-tone-soft text-ink'}`}>
              <span className={`grid size-11 shrink-0 place-items-center rounded-full ${on ? 'bg-white' : 'bg-surface text-lg font-black'}`}>{on ? <CheckIcon /> : fa(s.number)}</span>
              <span className="min-w-0 flex-1 truncate text-lg font-bold">{sessionName(s)}</span>
              {on && s.title && <span className="shrink-0 pl-3 text-sm font-medium">جلسه‌ی {fa(s.number)}</span>}
            </button>
          )
        })}
      </div>
      <div className="sticky bottom-20 -mx-5 mt-auto bg-page px-5 pt-3 pb-5">
        <button type="button" onClick={onStart} disabled={!picked.length || busy}
          className="squish squish-deep min-h-16 w-full rounded-full bg-action text-xl font-extrabold text-on-action disabled:bg-surface disabled:text-muted disabled:shadow-none">
          {busy ? 'یه لحظه…' : picked.length ? 'شروع آزمون' : 'یه جلسه انتخاب کن'}
        </button>
      </div>
    </main>
  )
}

const cheers = ['آفرین!', 'خودشه!', 'ایول!', 'همینه!', 'عالی بود!']
const comforts = ['نزدیک بود!', 'اشکال نداره، الان یادش می‌گیری', 'با تکرار جا می‌افته']
const pick = (l: string[], n: number) => l[n % l.length]!
const titles = { synonym: 'کدوم هم‌معنیشه؟', meaning: 'معنیش چیه؟', listen: 'گوش کن و بنویس' }

function Play({ builder, questions, onDone, onClose }: { builder: QuizBuilder; questions: Question[]; onDone(a: Answer[]): void; onClose(): void }) {
  const [list, setList] = useState(questions)
  const [answers, setAnswers] = useState<Answer[]>([])
  const [given, setGiven] = useState<string | null>(null)
  const [typed, setTyped] = useState('')
  const [reaction, setReaction] = useState<Reaction | null>(null)
  const { sessions } = useStore().library
  const input = useRef<HTMLInputElement>(null)
  const at = answers.length - (given === null ? 0 : 1)
  const q = list[at]!
  const last = given === null ? null : answers[at]!

  const answer = (text: string, correct: boolean) => {
    if (given !== null) return
    setGiven(text)
    setAnswers((a) => [...a, { question: q, given: text, correct }])
    setReaction((r) => ({ mood: correct ? 'happy' : 'oops', text: pick(correct ? cheers : comforts, at), n: (r?.n ?? 0) + 1 }))
    void saveAnswer(q.word.id, correct, false)
  }

  /** The word cannot be heard, so ask about it in writing. Never counts as a mistake. */
  const swap = () => {
    const other = builder.question(q.word, 'meaning') ?? builder.question(q.word, 'synonym')
    if (other) return setList((l) => l.map((x, i) => (i === at ? other : x)))
    const rest = list.filter((_, i) => i !== at)
    if (rest.length === 0) return onClose()
    if (at >= rest.length) return onDone(answers)
    setList(rest)
  }
  const listen = async (question: Question) => {
    const r = await playOrTell(question.word)
    if (r !== 'played') swapRef.current(question)
  }
  const swapRef = useRef((_: Question) => {})
  swapRef.current = (question) => { if (question === q && given === null) swap() }

  const next = () => {
    const following = list[at + 1]
    if (!following) return onDone(answers)
    setGiven(null)
    setTyped('')
    setReaction(null)
    // Started inside the tap, because phones only allow sound right after a touch.
    if (following.type === 'listen') void listen(following)
  }

  return (
    <Stage tone={toneOf(q, sessions)} at={at} total={list.length} label="آزمون" onClose={onClose} reaction={reaction}>
      <section className="flex min-h-36 shrink-0 flex-col items-center justify-center gap-2 rounded-[36px] bg-surface px-5 py-5 text-center">
        <h1 className="font-bold text-muted">{titles[q.type]}</h1>
        {q.type === 'listen' && given === null ? (
          <button type="button" aria-label="پخش کلمه" onClick={() => void listen(q)} className="squish grid size-20 place-items-center rounded-full bg-tone text-aubergine [&_svg]:size-9"><SpeakerIcon /></button>
        ) : (
          <div dir="ltr" lang="en" className="flex max-w-full items-center gap-3">
            <p className="min-w-0 font-en text-4xl leading-tight font-semibold break-words">{q.word.text}</p>
            <Speaker word={q.word} className="bg-tone-soft text-ink" />
          </div>
        )}
        {q.type === 'listen' && given !== null && <p className="text-lg font-bold">{q.group.meaningFa}</p>}
      </section>

      <div className={`mt-4 flex min-h-0 flex-1 flex-col gap-2.5 overflow-y-auto ${q.type === 'listen' ? '' : 'justify-end-safe'}`}>
        {q.type === 'listen' ? (
          <form className="grid gap-2.5" onSubmit={(e) => { e.preventDefault(); if (typed.trim()) { input.current?.blur(); answer(typed.trim(), spelledRight(typed, q.word.text)) } }}>
            <input ref={input} dir="ltr" lang="en" value={typed} readOnly={given !== null} onChange={(e) => setTyped(e.target.value)} aria-label="کلمه‌ای که شنیدی"
              autoComplete="off" autoCapitalize="off" autoCorrect="off" spellCheck={false} enterKeyHint="done" placeholder="…"
              className={`min-h-16 w-full rounded-full px-6 text-center font-en text-2xl font-medium outline-none focus-visible:outline-3 ${last ? (last.correct ? 'bg-[#0f7a55] text-white' : 'bg-[#8a3ffc] text-white') : 'bg-surface text-ink'}`} />
            {given === null && (
              <div className="flex gap-2.5">
                <button type="submit" disabled={!typed.trim()} className="squish squish-deep min-h-16 flex-1 rounded-full bg-aubergine text-lg font-extrabold text-white disabled:opacity-45 dark:bg-tone dark:text-aubergine">همینه</button>
                <button type="button" onClick={swap} className="squish min-h-16 rounded-full bg-surface px-6 font-bold">نمی‌تونم گوش بدم</button>
              </div>
            )}
          </form>
        ) : q.options.map((o) => {
          const state = given === null ? 'open' : o.correct ? 'right' : given === o.text ? 'wrong' : 'rest'
          return (
            <button key={o.key} type="button" disabled={given !== null} data-state={state} onClick={() => answer(o.text, o.correct)}
              dir={q.type === 'synonym' ? 'ltr' : 'rtl'} lang={q.type === 'synonym' ? 'en' : 'fa'}
              className={`squish min-h-16 shrink-0 rounded-[28px] px-6 py-2 text-center ${q.type === 'synonym' ? 'font-en text-2xl font-medium' : 'text-xl font-bold'} ${
                state === 'right' ? 'bg-[#0f7a55] text-white' : state === 'wrong' ? 'bg-[#8a3ffc] text-white' : state === 'rest' ? 'bg-surface text-ink opacity-50' : 'bg-surface text-ink'}`}>
              {o.text}
            </button>
          )
        })}
      </div>
      <div className={`mt-4 h-16 shrink-0 ${q.type === 'listen' && given === null ? '[@media(max-height:520px)]:hidden' : ''}`}>
        {given !== null && <button type="button" onClick={next} autoFocus className="pop squish squish-deep h-full w-full rounded-full bg-aubergine text-lg font-extrabold text-white dark:bg-tone dark:text-aubergine">{at + 1 < list.length ? 'بعدی' : 'ببینیم چی شد'}</button>}
      </div>
    </Stage>
  )
}

const toneOf = (q: Question, sessions: Session[]) => sessions.find((s) => s.id === q.group.sessionId)?.color ?? 0

function Result({ answers, busy, onAgain, onClose }: { answers: Answer[]; busy: boolean; onAgain(): void; onClose(): void }) {
  const { library } = useStore()
  const wrong = useMemo(() => answers.filter((a) => !a.correct), [answers])
  const right = answers.length - wrong.length
  const great = right / answers.length >= 0.7
  return (
    <main className="flex min-h-dvh flex-col bg-hero px-5 pt-8 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
      {great && <Confetti />}
      <div className="flex flex-1 flex-col items-center justify-center">
        <Mascot mood={great ? 'happy' : 'idle'} className={wrong.length ? 'w-36' : 'w-56'} />
        <h1 className="mt-5 text-center text-3xl leading-tight font-black">{fa(right)} از {fa(answers.length)}</h1>
        <p className="mt-1 text-center text-lg font-medium text-balance">
          {!wrong.length ? 'بی‌نقص بود!' : great ? 'خیلی خوب پیش رفتی. این‌ها رو هم یه مرور کن:' : 'شروع خوبیه. این‌ها رفتن توی کلمه‌های سختت تا بیشتر ببینیشون:'}
        </p>
        {wrong.length > 0 && (
          <ul className="mt-5 grid w-full gap-2.5">
            {wrong.map(({ question: q, given }) => (
              <li key={q.word.id} data-tone={toneOf(q, library.sessions)} className="rounded-[28px] bg-surface p-2">
                <div dir="ltr" lang="en" className="flex items-center gap-3 pl-4">
                  <span className="min-w-0 flex-1 font-en text-2xl font-semibold break-words">{q.word.text}</span>
                  <Speaker word={q.word} className="bg-tone-soft text-ink" />
                </div>
                <p className="px-4 text-muted">جواب تو: <bdi className={q.type === 'meaning' ? '' : 'font-en'}>{given}</bdi></p>
                <p className="mt-2 rounded-[20px] bg-tone px-4 py-2 font-bold text-aubergine">
                  {q.group.meaningFa}
                  {q.type === 'synonym' && <span dir="ltr" className="block text-left font-en font-medium">{q.word.text} = {q.options.find((o) => o.correct)!.text}</span>}
                </p>
              </li>
            ))}
          </ul>
        )}
      </div>
      <div className="mt-6 grid gap-3">
        <button type="button" onClick={onAgain} disabled={busy} className="squish squish-deep min-h-16 rounded-full bg-action text-lg font-extrabold text-on-action">یه آزمون دیگه</button>
        <Link href="/" onClick={onClose} className="squish flex min-h-16 items-center justify-center rounded-full bg-surface text-lg font-extrabold text-ink">برگرد خانه</Link>
      </div>
    </main>
  )
}
