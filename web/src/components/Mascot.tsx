export type Mood = 'idle' | 'happy' | 'oops' | 'sleep' | 'offline'

const INK = '#2b1242'
const SKIN = 'var(--m-skin)', SHADE = 'var(--m-shade)', LINE = 'var(--m-line)', BELLY = 'var(--m-belly)'
const ink = { fill: 'none', stroke: INK, strokeWidth: 5, strokeLinecap: 'round' } as const
const edge = { stroke: LINE, strokeWidth: 4, strokeLinejoin: 'round' } as const

/** A tube with an outline: tail, arms and legs. */
const Limb = ({ d, width = 13, color = SKIN }: { d: string; width?: number; color?: string }) => (
  <g fill="none" strokeLinecap="round" strokeLinejoin="round">
    <path d={d} stroke={LINE} strokeWidth={width + 8} />
    <path d={d} stroke={color} strokeWidth={width} />
  </g>
)

/** Chameleons have mittens: two fat fingers. */
const Hand = ({ x, y, turn = 0, color = SKIN }: { x: number; y: number; turn?: number; color?: string }) => (
  <g transform={`translate(${x} ${y}) rotate(${turn})`}>
    <circle r="9" fill={color} {...edge} />
    <path d="M-9 0h7" {...edge} fill="none" strokeWidth="3.5" strokeLinecap="round" />
  </g>
)
const Foot = ({ x, color = SKIN }: { x: number; color?: string }) => (
  <g transform={`translate(${x} 167)`}>
    <rect x="-17" y="-8" width="32" height="16" rx="8" fill={color} {...edge} />
    <path d="M-7 7v-5" {...edge} fill="none" strokeWidth="3.5" strokeLinecap="round" />
  </g>
)

const TAIL = 'M130 152C166 170 205 150 203 116C201 84 160 80 157 108C155 130 184 134 185 115'
/** Offline, the tail is a cable with nothing to plug into. */
const CABLE = 'M130 152C160 168 190 158 189 128C188 114 180 108 181 92'
const HEAD = 'M27 88C17 72 27 55 48 48C66 42 80 41 98 32C116 23 136 15 149 23C163 32 157 46 153 61C148 88 130 106 97 108C66 110 38 106 27 88Z'

function Eye({ x, y, r, mood, far }: { x: number; y: number; r: number; mood: Mood; far?: boolean }) {
  const k = r / 18
  if (mood === 'happy' || mood === 'sleep') {
    const bend = mood === 'happy' ? -13 * k : 9 * k
    return <path d={`M${x - 11 * k} ${y + (bend < 0 ? 4 : -1)}q${11 * k} ${bend * 1.4} ${22 * k} 0`} {...ink} strokeWidth={far ? 4.5 : 5.5} />
  }
  // Each eye goes its own way, as a chameleon's do.
  const [dx, dy] = mood === 'oops' ? (far ? [-3, -4] : [5, 5]) : mood === 'offline' ? [6, 4] : [-3, 1]
  return (
    <g className="m-eye">
      <circle cx={x} cy={y} r={r} fill="#fff" />
      <g className={far ? 'm-look m-look-far' : 'm-look'}>
        <circle cx={x + dx * k} cy={y + dy * k} r={r * 0.66} fill={INK} />
        <circle cx={x + dx * k + r * 0.22} cy={y + dy * k - r * 0.26} r={r * 0.22} fill="#fff" />
        <circle cx={x + dx * k - r * 0.24} cy={y + dy * k + r * 0.26} r={r * 0.1} fill="#fff" />
      </g>
    </g>
  )
}

function Mouth({ mood }: { mood: Mood }) {
  switch (mood) {
    case 'happy': return (
      <g>
        <path d="M36 81C54 89 80 89 101 78C99 95 84 105 67 104C50 103 39 94 36 81Z" fill={INK} />
        <path d="M50 98C55 88 72 87 82 97C78 102 73 104 67 104C60 103 54 102 50 98Z" fill="#ff6f86" />
      </g>
    )
    case 'idle': return <path d="M36 84C52 97 82 98 101 84" {...ink} />
    case 'oops': return <path d="M42 92q7-8 14 0t14 0t14-2" {...ink} />
    case 'offline': return <path d="M42 94C54 86 74 86 88 92" {...ink} />
    case 'sleep': return <path d="M46 91C58 97 76 97 90 90" {...ink} />
  }
}

/**
 * Hamham («هم‌هم»), a chameleon: one creature in many colors, like one meaning in many words.
 * It wears the "=" of every card on its side, and changes color with its mood.
 */
export function Mascot({ mood = 'idle', className }: { mood?: Mood; className?: string }) {
  const up = mood === 'happy'
  return (
    <svg viewBox="0 0 212 180" className={`mascot ${className ?? ''}`} data-mood={mood} aria-hidden="true">
      <g>
        <g className="m-tail">
          <Limb d={mood === 'offline' ? CABLE : TAIL} width={mood === 'offline' ? 9 : 12} />
          {mood === 'offline' && (
            <g fill="#ffe066" {...edge}>
              <path d="M175 66v-12M188 66v-12" strokeWidth="6" strokeLinecap="round" />
              <rect x="167" y="66" width="29" height="25" rx="8" />
            </g>
          )}
        </g>

        {/* Far side */}
        <Limb d={up ? 'M80 122Q60 130 46 124' : 'M78 120Q64 128 62 138'} width={10} color={SHADE} />
        <Hand x={up ? 43 : 61} y={up ? 122 : 141} turn={up ? 35 : -60} color={SHADE} />
        <Foot x={84} color={SHADE} />

        {/* Ridge, body, belly */}
        <g fill="var(--m-ridge)" {...edge}>
          <circle cx="147" cy="104" r="8" /><circle cx="155" cy="119" r="8" /><circle cx="157" cy="135" r="7" />
        </g>
        <path d="M74 98C62 122 66 166 98 167L132 167C156 166 162 138 152 114C146 98 128 88 104 88C90 88 80 90 74 98Z" fill={SKIN} {...edge} />
        <path d="M78 104C69 124 72 160 96 164C108 160 108 136 103 120C99 106 86 98 78 104Z" fill={BELLY} />
        <g className="m-equals" transform="rotate(-8 130 124)" fill="var(--m-mark)">
          <rect x="115" y="114" width="30" height="8" rx="4" /><rect x="115" y="127" width="30" height="8" rx="4" />
        </g>

        {/* Near side */}
        <path d="M112 164C110 148 122 141 135 144C149 148 155 158 149 166C145 171 132 171 118 171Z" fill={SKIN} {...edge} />
        <Foot x={118} />

        <g className="m-head">
          <g fill="var(--m-ridge)" {...edge}>
            <circle cx="104" cy="28" r="8" /><circle cx="121" cy="20" r="9" /><circle cx="140" cy="17" r="9" /><circle cx="156" cy="28" r="9" /><circle cx="157" cy="46" r="8" />
          </g>
          <circle cx="50" cy="52" r="19" fill={SKIN} {...edge} />
          <path d={HEAD} fill={SKIN} {...edge} />
          <g fill={SHADE}><circle cx="139" cy="37" r="5" /><circle cx="141" cy="53" r="3.5" /><circle cx="127" cy="33" r="3" /></g>
          <circle cx="50" cy="50" r="17" fill={SKIN} />
          <Eye x={49} y={51} r={13} mood={mood} far />
          <circle cx="99" cy="61" r="27" fill={SHADE} />
          <circle cx="98" cy="61" r="23" fill={SKIN} />
          <Eye x={97} y={61} r={18} mood={mood} />
          <circle cx="31" cy="74" r="2.4" fill={LINE} /><circle cx="39" cy="71" r="2.4" fill={LINE} />
          <ellipse cx="118" cy="91" rx="8" ry="5" fill="var(--m-blush)" />
          <Mouth mood={mood} />
        </g>
        <Limb d={up ? 'M110 124Q100 138 84 130' : 'M108 120Q108 134 96 140'} width={11} />
        <Hand x={up ? 80 : 93} y={up ? 127 : 141} turn={up ? 35 : -20} />

        {mood === 'sleep' && (
          <g fill="var(--ink)" fontFamily="var(--font-en)" fontWeight="600">
            <text className="m-z" x="174" y="36" fontSize="26">z</text>
            <text className="m-z" x="191" y="15" fontSize="19" style={{ animationDelay: '.7s' }}>z</text>
          </g>
        )}
      </g>
    </svg>
  )
}
