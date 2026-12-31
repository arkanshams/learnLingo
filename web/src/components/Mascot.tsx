export type Mood = 'idle' | 'happy' | 'oops' | 'sleep' | 'offline'

const INK = '#2b1242'
const pose: Record<Mood, { top: string; bottom: string }> = {
  idle: { top: 'none', bottom: 'none' },
  happy: { top: 'translateY(-9px)', bottom: 'none' },
  oops: { top: 'translate(-3px, -3px) rotate(-7deg)', bottom: 'translateX(3px)' },
  sleep: { top: 'translateY(7px)', bottom: 'none' },
  offline: { top: 'translateY(-1px) rotate(3deg)', bottom: 'none' },
}

const line = { fill: 'none', stroke: INK, strokeWidth: 5, strokeLinecap: 'round' } as const

function Eyes({ mood }: { mood: Mood }) {
  if (mood === 'happy') return <g {...line}><path d="M42 40q8-11 16 0" /><path d="M82 40q8-11 16 0" /></g>
  if (mood === 'sleep') return <g {...line}><path d="M42 37q8 7 16 0" /><path d="M82 37q8 7 16 0" /></g>
  const [dx, dy] = mood === 'oops' ? [-3, 3] : mood === 'offline' ? [4, 4] : [1, 1]
  const r = mood === 'oops' ? [9, 12] : mood === 'offline' ? [12, 12] : [11, 11]
  return (
    <g className="m-eyes">
      {[50, 90].map((x, i) => (
        <g key={x}>
          <circle cx={x} cy="38" r={r[i]} fill="#fff" />
          <circle cx={x + dx} cy={38 + dy} r="5.5" fill={INK} />
          <circle cx={x + dx + 2} cy={36 + dy} r="1.8" fill="#fff" />
        </g>
      ))}
    </g>
  )
}

function Mouth({ mood }: { mood: Mood }) {
  switch (mood) {
    case 'happy': return (
      <g>
        <path d="M38 44h64v22q0 25-32 25T38 66z" fill={INK} />
        <path d="M50 84q4-11 20-11t20 11q-8 7-20 7t-20-7z" fill="#ff9fb0" />
      </g>
    )
    case 'idle': return <path d="M46 52h48v14q0 16-24 16T46 66z" fill={INK} />
    case 'oops': return <ellipse cx="72" cy="66" rx="10" ry="12" fill={INK} />
    case 'offline': return <path d="M54 76q8-9 16 0t16 0" {...line} />
    case 'sleep': return null
  }
}

/**
 * Hamham («هم‌هم»): an equals sign that came alive, because every card in this app
 * says "this = that". The mouth joins its two bars.
 */
export function Mascot({ mood = 'idle', className }: { mood?: Mood; className?: string }) {
  const p = pose[mood]
  const armUp = mood === 'happy'
  return (
    <svg viewBox="0 0 140 124" className={`mascot ${className ?? ''}`} data-mood={mood} aria-hidden="true">
      <g>
        <g fill="none" stroke="#d93a4f" strokeWidth="9" strokeLinecap="round" strokeLinejoin="round">
          <path d="M50 98v18h-6" /><path d="M90 98v18h6" />
        </g>
        <g fill="none" stroke="#ff7438" strokeWidth="9" strokeLinecap="round">
          <path d={armUp ? 'M20 80Q2 70 4 48' : 'M20 82Q6 88 8 102'} />
          <path d={armUp ? 'M120 80q18-10 16-32' : mood === 'oops' ? 'M120 82q16-4 8-26' : mood === 'offline' ? 'M120 84q18-2 15-22' : 'M120 82q14 6 12 20'} />
        </g>
        <rect className="m-bottom" style={{ transform: p.bottom }} x="16" y="68" width="108" height="34" rx="17" fill="#ff7438" />
        {mood === 'offline' && (
          /* Holding up a plug with nowhere to go. */
          <g className="stroke-aubergine dark:stroke-[#e4d6f2]" fill="none" strokeLinecap="round" strokeWidth="4">
            <path d="M137 62q14 22 5 38t2 20" />
            <path d="M131 38v-9M142 38v-9" strokeWidth="4.5" />
            <rect x="125" y="39" width="23" height="20" rx="6" className="fill-aubergine dark:fill-[#e4d6f2]" />
          </g>
        )}
        <Mouth mood={mood} />
        <g className="m-top" style={{ transform: p.top }}>
          <rect x="12" y="16" width="116" height="42" rx="21" fill="#ff4f6d" />
          <Eyes mood={mood} />
        </g>
        {mood === 'sleep' && (
          <g className="fill-ink font-en" fontWeight="600">
            <text className="m-z" x="122" y="18" fontSize="18">z</text>
            <text className="m-z" x="132" y="4" fontSize="13" style={{ animationDelay: '.7s' }}>z</text>
          </g>
        )}
      </g>
    </svg>
  )
}
