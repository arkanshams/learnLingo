import { useState } from 'react'

const colors = ['#ff4f6d', '#ff9a3d', '#ffc629', '#3fd0b6', '#6cc3ff', '#b79bff', '#ff8fb5']

/** Little falling equals signs. */
export function Confetti() {
  const [bits] = useState(() => Array.from({ length: 34 }, (_, i) => ({
    left: `${Math.random() * 100}%`, color: colors[i % colors.length],
    '--r': `${Math.random() * 360}deg`, '--d': `${2.2 + Math.random() * 1.8}s`, '--w': `${Math.random() * 0.7}s`,
  })))
  return (
    <div className="confetti pointer-events-none fixed inset-0 z-20 overflow-hidden" aria-hidden="true">
      {bits.map((style, i) => (
        <i key={i} style={style}>
          <svg width="22" height="16" fill="currentColor"><rect width="22" height="6.5" rx="3.2" /><rect y="9.5" width="22" height="6.5" rx="3.2" /></svg>
        </i>
      ))}
    </div>
  )
}
