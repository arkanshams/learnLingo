export type Mood = 'idle' | 'happy' | 'oops' | 'sleep' | 'offline'

const INK = '#2b1242'
const LINE = 'var(--m-line)'
const TOP_SKIN = 'var(--m-top)', BOTTOM_SKIN = 'var(--m-bottom)', BOTTOM_SHADE = 'var(--m-bottom-shade)'
const edge = { stroke: LINE, strokeWidth: 4, strokeLinejoin: 'round' } as const
const ink = { fill: 'none', stroke: INK, strokeWidth: 5, strokeLinecap: 'round' } as const

const Limb = ({ d }: { d: string }) => (
  <g fill="none" strokeLinecap="round">
    <path d={d} stroke={LINE} strokeWidth="19" />
    <path d={d} stroke={BOTTOM_SKIN} strokeWidth="11" />
  </g>
)
const Hand = ({ x, y }: { x: number; y: number }) => <circle cx={x} cy={y} r="10.5" fill={BOTTOM_SKIN} {...edge} />

const TOP = 'M60 40C88 30 130 31 154 38C178 45 186 62 180 82C174 99 148 104 106 104C64 104 38 101 32 83C26 63 36 47 60 40Z'
const TOP_SHADE = 'M32 83C38 101 64 104 106 104C148 104 174 99 180 82C182 77 183 72 182 68C174 86 148 92 106 92C64 92 38 90 30 70C30 75 31 79 32 83Z'
const BOTTOM = 'M70 110C94 105 118 105 142 110C164 114 173 127 169 141C164 157 140 161 106 161C72 161 48 157 43 141C39 127 48 114 70 110Z'
const BELLY_SHADE = 'M43 141C48 157 72 161 106 161C140 161 164 157 169 141C170 138 170 135 170 132C161 146 138 150 106 150C74 150 51 147 42 133C42 136 42 138 43 141Z'
/** An opening quotation mark; it wears two. */
const QUOTE = 'M128 42C118 24 126 4 143 4C154 4 160 12 158 20C156 29 148 32 141 29C138 33 138 37 140 42Z'

/** One eye is bigger than the other. Nobody knows why. */
const EYES = [{ x: 82, y: 59, r: 23 }, { x: 135, y: 62, r: 16 }]
const look: Record<Mood, [number, number][]> = {
  idle: [[2, 1], [1, 1]], happy: [[0, 0], [0, 0]], oops: [[-5, 4], [4, -4]], sleep: [[0, 0], [0, 0]], offline: [[3, 7], [2, 5]],
}

function Eyes({ mood }: { mood: Mood }) {
  return EYES.map(({ x, y, r }, i) => {
    if (mood === 'happy') return <path key={x} d={`M${x - r * 0.62} ${y + 4}q${r * 0.62} ${-r * 0.95} ${r * 1.24} 0`} {...ink} strokeWidth="6" />
    if (mood === 'sleep') return <path key={x} d={`M${x - r * 0.62} ${y}q${r * 0.62} ${r * 0.65} ${r * 1.24} 0`} {...ink} strokeWidth="5.5" />
    const [dx, dy] = look[mood][i]!
    return (
      <g key={x} className="m-eye">
        <circle cx={x} cy={y} r={r} fill="#fff" />
        <g className={i ? 'm-look m-look-small' : 'm-look'}>
          <circle cx={x + dx} cy={y + dy} r={r * 0.62} fill={INK} />
          <circle cx={x + dx + r * 0.22} cy={y + dy - r * 0.24} r={r * 0.21} fill="#fff" />
          <circle cx={x + dx - r * 0.22} cy={y + dy + r * 0.24} r={r * 0.1} fill="#fff" />
        </g>
      </g>
    )
  })
}

/** The mouth is whatever lies between the two halves. */
function Mouth({ mood }: { mood: Mood }) {
  switch (mood) {
    case 'idle': return (
      <g>
        <path d="M62 88H150V112C150 130 130 137 106 137S62 130 62 112Z" fill={INK} />
        <path d="M78 129C84 119 97 118 106 121C115 118 128 119 134 129C127 134 118 137 106 137S85 134 78 129Z" fill="#ff8fa6" />
        <path d="M80 100H96V111a8 8 0 0 1-16 0Z" fill="#fff" />
      </g>
    )
    case 'happy': return (
      <g>
        <path d="M56 78H156V116C156 139 134 148 106 148S56 139 56 116Z" fill={INK} />
        <path d="M74 138C80 123 96 120 106 125C116 120 132 123 138 138C130 145 119 148 106 148S82 145 74 138Z" fill="#ff8fa6" />
        <path d="M76 84H93V99a8.5 8.5 0 0 1-17 0Z" fill="#fff" />
      </g>
    )
    case 'oops': return <path d="M86 88H130V116a22 17 0 0 1-44 0Z" fill={INK} />
    default: return null
  }
}

/**
 * Hamham («هم‌هم»), species unknown. Its two halves are an equals sign: two different words, so two
 * different colors. Get an answer right and both halves turn the same color, because they mean the same.
 */
export function Mascot({ mood = 'idle', className }: { mood?: Mood; className?: string }) {
  const arms: Record<Mood, [string, number, number][]> = {
    idle: [['M52 130Q30 131 25 146', 24, 149], ['M160 130Q182 131 187 146', 188, 149]],
    happy: [['M52 128Q22 122 18 92', 17, 88], ['M160 128Q190 122 194 92', 195, 88]],
    oops: [['M52 130Q30 133 28 148', 28, 151], ['M160 130Q200 126 190 90', 188, 86]],
    sleep: [['M52 134Q36 140 34 152', 34, 155], ['M160 134Q176 140 178 152', 178, 155]],
    offline: [['M52 132Q32 136 30 152', 30, 155], ['M160 132Q180 136 182 152', 182, 155]],
  }
  return (
    <svg viewBox="0 0 212 180" className={`mascot ${className ?? ''}`} data-mood={mood} aria-hidden="true">
      <g>
        {[72, 106, 140].map((x) => <rect key={x} x={x - 14} y="155" width="28" height="19" rx="9.5" fill={BOTTOM_SKIN} {...edge} />)}
        <g className="m-bottom">
          {arms[mood].map(([d, x, y]) => <g key={x}><Limb d={d} /><Hand x={x} y={y} /></g>)}
          <path d={BOTTOM} fill={BOTTOM_SKIN} {...edge} />
          <path d={BELLY_SHADE} fill={BOTTOM_SHADE} />
          <path d={BOTTOM} fill="none" {...edge} />
          <path d="M54 131C55 124 61 120 68 118" {...ink} stroke="#fff" opacity=".45" />
          <g fill={BOTTOM_SHADE}><circle cx="150" cy="123" r="4.5" /><circle cx="158" cy="133" r="3" /><circle cx="145" cy="134" r="2.5" /></g>
          {mood === 'offline' && <path d="M90 112v10M122 112v10" {...ink} strokeWidth="7" />}
        </g>

        <Mouth mood={mood} />

        <g className="m-top">
          {mood === 'offline' && (
            <g fill="#ffe066" {...edge}><rect x="85" y="94" width="11" height="27" rx="4" /><rect x="117" y="94" width="11" height="27" rx="4" /></g>
          )}
          <g className="m-tuft" fill="var(--m-tuft)" {...edge}>
            <path d={QUOTE} transform="translate(30 7) rotate(8 134 42)" /><path d={QUOTE} />
          </g>
          {EYES.map(({ x, y, r }) => <circle key={x} cx={x} cy={y} r={r + 9} fill={TOP_SKIN} {...edge} />)}
          <path d={TOP} fill={TOP_SKIN} {...edge} />
          <path d={TOP_SHADE} fill="var(--m-top-shade)" />
          <path d={TOP} fill="none" {...edge} />
          {EYES.map(({ x, y, r }) => <circle key={x} cx={x} cy={y} r={r + 7} fill={TOP_SKIN} />)}
          <path d="M42 70C43 59 47 54 54 50" {...ink} stroke="#fff" strokeWidth="6" opacity=".45" />
          <g fill="var(--m-top-shade)"><circle cx="164" cy="58" r="5" /><circle cx="171" cy="70" r="3.5" /><circle cx="161" cy="71" r="3" /></g>
          <g fill="var(--m-blush)"><ellipse cx="50" cy="88" rx="9" ry="5.5" /><ellipse cx="155" cy="88" rx="8" ry="5" /></g>
          <Eyes mood={mood} />
        </g>

        {mood === 'sleep' && (
          <g fill="var(--ink)" fontFamily="var(--font-en)" fontWeight="600">
            <text className="m-z" x="196" y="34" fontSize="26">z</text>
            <text className="m-z" x="211" y="12" fontSize="19" style={{ animationDelay: '.7s' }}>z</text>
          </g>
        )}
      </g>
    </svg>
  )
}
