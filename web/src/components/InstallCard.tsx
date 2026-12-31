import { useEffect, useState, useSyncExternalStore, type ReactNode } from 'react'
import { db } from '../lib/db.ts'
import { CloseIcon, PlusIcon, ShareIcon } from './Icons.tsx'

interface InstallEvent extends Event { prompt(): Promise<{ outcome: 'accepted' | 'dismissed' }> }

let pending: InstallEvent | null = null
const listeners = new Set<() => void>()
const set = (e: InstallEvent | null) => { pending = e; listeners.forEach((l) => l()) }
// Registered at load: the browser may offer this before the home page is on screen.
addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); set(e as InstallEvent) })
addEventListener('appinstalled', () => set(null))
const subscribe = (l: () => void) => (listeners.add(l), () => listeners.delete(l))

const installed = () => matchMedia('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true
const isApple = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)

const Step = ({ icon, children }: { icon: ReactNode; children: ReactNode }) => (
  <li className="flex items-center gap-3"><span className="grid size-10 shrink-0 place-items-center rounded-full bg-page">{icon}</span><span>{children}</span></li>
)

export function InstallCard() {
  const event = useSyncExternalStore(subscribe, () => pending)
  const [hidden, setHidden] = useState(true)
  useEffect(() => { void db.settings.get('install-hidden').then((s) => setHidden(!!s?.value)) }, [])
  const apple = isApple()
  if (hidden || installed() || (!event && !apple)) return null

  return (
    <section className="mx-5 mt-8 rounded-[32px] bg-surface p-5">
      <div className="flex items-start justify-between gap-3">
        <h2 className="text-xl font-extrabold">بذارش روی صفحه‌ی گوشیت</h2>
        <button type="button" aria-label="فعلا نه" className="-mt-2 -ml-2 grid size-12 shrink-0 place-items-center rounded-full text-muted transition-transform active:scale-90"
          onClick={() => { setHidden(true); void db.settings.put({ key: 'install-hidden', value: true }) }}><CloseIcon /></button>
      </div>
      <p className="text-muted">مثل یه اپ باز می‌شه و بدون اینترنت هم کار می‌کنه.</p>
      {event ? (
        <button type="button" className="squish squish-deep mt-4 min-h-14 w-full rounded-full bg-action text-lg font-extrabold text-on-action"
          onClick={() => void event.prompt().finally(() => set(null))}>نصب کن</button>
      ) : (
        <ol className="mt-4 grid gap-3 font-medium">
          <Step icon={<ShareIcon />}>توی Safari دکمه‌ی اشتراک‌گذاری رو بزن</Step>
          <Step icon={<PlusIcon />}><span dir="ltr" className="font-en">Add to Home Screen</span> رو انتخاب کن</Step>
        </ol>
      )}
    </section>
  )
}
