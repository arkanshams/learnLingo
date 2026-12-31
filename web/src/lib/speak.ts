import type { Word } from '@learn-lingo/shared'
import { reallyOnline } from './online.ts'
import { toast } from './toast.ts'

export type PlayResult = 'played' | 'offline' | 'unavailable'

export const OFFLINE_TEXT = 'برای شنیدن تلفظ، به اینترنت وصل شو 🎧'

const START_LIMIT = 6000
const player = new Audio()
player.preload = 'none'
// Let go of the sound as soon as it ends; the next tap streams it again.
player.addEventListener('ended', release)
let turn = 0

function release() {
  player.removeAttribute('src')
  player.load()
}

const after = (ms: number) => new Promise<'late'>((r) => setTimeout(r, ms, 'late'))

async function recording(id: string): Promise<boolean> {
  // A fresh address each time: Chrome keeps played media in memory even with no-store.
  player.src = `/api/audio/${encodeURIComponent(id)}?play=${Date.now()}`
  try {
    return (await Promise.race([player.play(), after(START_LIMIT)])) !== 'late'
  } catch {
    return false
  }
}

async function voices(): Promise<SpeechSynthesisVoice[]> {
  const now = speechSynthesis.getVoices()
  if (now.length) return now
  await Promise.race([new Promise((r) => speechSynthesis.addEventListener('voiceschanged', r, { once: true })), after(500)])
  return speechSynthesis.getVoices()
}

async function browserVoice(text: string): Promise<boolean> {
  if (!('speechSynthesis' in window)) return false
  const all = await voices()
  const english = all.filter((v) => /^en\b/i.test(v.lang.replace('_', '-')))
  const voice = english.find((v) => /us/i.test(v.lang)) ?? english[0]
  if (all.length && !voice) return false
  const u = new SpeechSynthesisUtterance(text)
  u.lang = voice?.lang ?? 'en-US'
  if (voice) u.voice = voice
  u.rate = 0.9
  const started = new Promise<boolean>((r) => { u.onstart = () => r(true); u.onerror = () => r(false) })
  speechSynthesis.cancel()
  speechSynthesis.speak(u)
  if ((await Promise.race([started, after(3000)])) === true) return true
  speechSynthesis.cancel()
  return false
}

/** Plays a word, online only: the real recording, else the browser's English voice. */
export async function play(word: Word): Promise<PlayResult> {
  const mine = ++turn
  player.pause()
  if ('speechSynthesis' in window) speechSynthesis.cancel()
  if (!navigator.onLine) return 'offline'
  if (word.hasAudio && (await recording(word.id))) return 'played'
  if (mine !== turn) return 'played' // Another word was tapped meanwhile.
  release()
  if (!(await reallyOnline())) return 'offline'
  if (mine !== turn) return 'played'
  return (await browserVoice(word.text)) || mine !== turn ? 'played' : 'unavailable'
}

export async function playOrTell(word: Word): Promise<PlayResult> {
  const r = await play(word)
  if (r === 'offline') toast(OFFLINE_TEXT)
  if (r === 'unavailable') toast('برای این کلمه صدایی پیدا نشد')
  return r
}
