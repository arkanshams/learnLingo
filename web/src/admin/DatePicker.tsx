import { localDay } from '@learn-lingo/shared'
import { useState } from 'react'
import { CalendarIcon, NextIcon, PrevIcon } from '../components/Icons.tsx'
import { fa } from '../lib/fa.ts'
import { fromIso, MONTHS, monthGrid, shiftMonth, WEEKDAYS } from '../lib/jalali.ts'
import { Button, field, Sheet } from './ui.tsx'

/** Shows and picks Jalali dates; the value stays a Gregorian ISO day. */
export function DatePicker({ label, value, onChange }: { label: string; value: string; onChange(iso: string): void }) {
  const [open, setOpen] = useState(false)
  const selected = fromIso(value)
  const [view, setView] = useState({ year: selected.year, month: selected.month })
  const today = localDay()
  const { lead, days } = monthGrid(view)
  const choose = (iso: string) => { onChange(iso); setOpen(false) }
  const text = `${fa(selected.day)} ${MONTHS[selected.month - 1]} ${fa(selected.year)}`

  return (
    <div className="grid gap-1.5">
      <span className="text-sm font-bold">{label}</span>
      <button type="button" aria-label={`${label}: ${text}`} className={`${field} flex items-center justify-between text-right`}
        onClick={() => { setView({ year: selected.year, month: selected.month }); setOpen(true) }}>{text}<CalendarIcon /></button>
      {open && (
        <Sheet title="تاریخ جلسه" onClose={() => setOpen(false)}>
          <div className="flex items-center justify-between">
            <button type="button" aria-label="ماه قبل" onClick={() => setView((v) => shiftMonth(v, -1))} className="grid size-12 place-items-center rounded-full bg-page"><PrevIcon /></button>
            <p aria-live="polite" className="text-lg font-extrabold">{MONTHS[view.month - 1]} {fa(view.year)}</p>
            <button type="button" aria-label="ماه بعد" onClick={() => setView((v) => shiftMonth(v, 1))} className="grid size-12 place-items-center rounded-full bg-page"><NextIcon /></button>
          </div>
          <div className="mt-3 grid grid-cols-7 justify-items-center text-center">
            {WEEKDAYS.map((d) => <span key={d} aria-hidden="true" className="py-2 text-sm font-bold text-muted">{d}</span>)}
            {Array.from({ length: lead }, (_, i) => <span key={`lead${i}`} />)}
            {days.map((iso, i) => (
              <button key={iso} type="button" data-date={iso} aria-pressed={iso === value} aria-label={`${fa(i + 1)} ${MONTHS[view.month - 1]}`} onClick={() => choose(iso)}
                className={`grid h-12 w-full max-w-12 place-items-center rounded-full text-lg font-medium ${iso === value ? 'bg-action font-extrabold text-on-action' : iso === today ? 'bg-page font-extrabold' : ''}`}>{fa(i + 1)}</button>
            ))}
          </div>
          <Button kind="page" className="mt-4 min-h-14 w-full" onClick={() => choose(today)}>امروز</Button>
        </Sheet>
      )}
    </div>
  )
}
