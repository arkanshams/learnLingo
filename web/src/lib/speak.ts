import { toast } from './toast.ts'

/** navigator.onLine only knows about the network card, so ask our own server too. */
async function reallyOnline(): Promise<boolean> {
  if (!navigator.onLine) return false
  try {
    const r = await fetch(`/favicon.svg?ping=${Date.now()}`, {
      method: 'HEAD', cache: 'no-store', signal: AbortSignal.timeout(4000),
    })
    return r.ok
  } catch {
    return false
  }
}

/** Preview only: browser voice. Real recordings, streamed through the server, come next. */
export async function speak(text: string): Promise<void> {
  if (!(await reallyOnline())) return toast('برای شنیدن تلفظ، به اینترنت وصل شو 🎧')
  const synth = window.speechSynthesis
  const voice = synth?.getVoices().find((v) => v.lang.startsWith('en'))
  if (!synth || (synth.getVoices().length > 0 && !voice)) return toast('این گوشی صدای انگلیسی نداره')
  const u = new SpeechSynthesisUtterance(text)
  u.lang = voice?.lang ?? 'en-US'
  if (voice) u.voice = voice
  u.rate = 0.9
  synth.cancel()
  synth.speak(u)
}
