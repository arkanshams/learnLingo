import type { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode } from 'react'
import { useEffect, useRef } from 'react'
import { Link } from 'wouter'
import { PrevIcon } from '../components/Icons.tsx'

const kinds = {
  main: 'squish-deep bg-action text-on-action',
  soft: 'bg-surface text-ink',
  page: 'bg-page text-ink',
  danger: 'squish-deep bg-[#b3203a] text-white',
}

export const Button = ({ kind = 'soft', className = '', ...p }: ButtonHTMLAttributes<HTMLButtonElement> & { kind?: keyof typeof kinds }) => (
  <button type="button" {...p} className={`squish inline-flex min-h-12 items-center justify-center gap-2 rounded-full px-5 font-bold disabled:opacity-45 ${kinds[kind]} ${className}`} />
)

export const field = 'min-h-12 w-full rounded-[18px] bg-page px-4 py-2 text-ink outline-none focus-visible:outline-3 focus-visible:outline-ink'

export const Field = ({ label, className = '', ...p }: InputHTMLAttributes<HTMLInputElement> & { label: string }) => (
  <label className="grid gap-1.5"><span className="text-sm font-bold">{label}</span><input {...p} className={`${field} ${className}`} /></label>
)

export const Problem = ({ children }: { children: ReactNode }) => (
  <p role="alert" className="rounded-[18px] bg-[#b3203a] px-4 py-3 font-bold text-white">{children}</p>
)

export const Page = ({ title, back, action, children }: { title: string; back?: string; action?: ReactNode; children: ReactNode }) => (
  <main className="px-5 pt-[max(1rem,env(safe-area-inset-top))] pb-12">
    <header className="flex min-h-12 items-center gap-1">
      {back && <Link href={back} aria-label="برگشت" className="-mr-3 grid size-12 place-items-center rounded-full"><PrevIcon /></Link>}
      <h1 className="min-w-0 flex-1 truncate text-2xl font-black">{title}</h1>
      {action}
    </header>
    <div className="mt-5 grid gap-4">{children}</div>
  </main>
)

/** A sheet from the bottom of the screen, within thumb reach. */
export function Sheet({ title, onClose, children }: { title: string; onClose(): void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => { const d = ref.current!; d.showModal(); return () => d.close() }, [])
  return (
    <dialog ref={ref} onCancel={(e) => { e.preventDefault(); onClose() }} onClick={(e) => { if (e.target === ref.current) onClose() }} aria-label={title}
      className="mx-auto mt-auto mb-0 max-h-[92dvh] w-full max-w-[480px] overflow-y-auto rounded-t-[32px] bg-surface p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] text-ink backdrop:bg-aubergine/60">
      <h2 className="mb-4 text-xl font-extrabold">{title}</h2>
      {children}
    </dialog>
  )
}

export function Confirm({ title, text, yes, busy, onYes, onClose }: { title: string; text: string; yes: string; busy: boolean; onYes(): void; onClose(): void }) {
  return (
    <Sheet title={title} onClose={onClose}>
      <p>{text}</p>
      <div className="mt-5 grid gap-2.5">
        <Button kind="danger" disabled={busy} onClick={onYes} className="min-h-14">{yes}</Button>
        <Button kind="page" onClick={onClose} className="min-h-14">نه، بمونه</Button>
      </div>
    </Sheet>
  )
}
