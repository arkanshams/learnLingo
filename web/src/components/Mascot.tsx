import { useId } from 'react'

export type Mood = 'idle' | 'happy' | 'oops' | 'sleep' | 'offline'

const TOP = 'var(--m-top)', BOTTOM = 'var(--m-bottom)', LINE = 'var(--m-line)', PAPER = '#fff4e3', INK = '#2b1242'

/** Halftone shading, like cheap print: dots that grow toward the bottom right. */
function halftone(x0: number, y0: number, w: number, h: number) {
  let d = ''
  for (let row = 0, y = y0; y <= y0 + h; row++, y += 4.6) {
    for (let x = x0 + (row % 2) * 2.7; x <= x0 + w; x += 5.4) {
      const r = 3.1 * (((y - y0) / h) * 0.8 + ((x - x0) / w) * 0.5 - 0.48)
      if (r > 0.45) d += `M${(x - r).toFixed(1)} ${y.toFixed(1)}a${r.toFixed(1)} ${r.toFixed(1)} 0 1 0 ${(2 * r).toFixed(1)} 0a${r.toFixed(1)} ${r.toFixed(1)} 0 1 0 ${(-2 * r).toFixed(1)} 0`
    }
  }
  return d
}
const TOP_DOTS = halftone(30, 32, 152, 60), BOTTOM_DOTS = halftone(40, 94, 132, 46)

/** The two halves are strokes, so they can bend: "=" at rest, "≈" when the answer was only close. */
const bars: Record<Mood, [string, string]> = {
  idle: ['M58 62H154', 'M62 117H150'],
  happy: ['M58 60H154', 'M62 113Q106 125 150 113'],
  oops: ['M56 66C74 46 92 52 106 62S140 78 156 58', 'M60 121C76 105 92 108 106 117S136 130 152 113'],
  sleep: ['M58 64H154', 'M62 117H150'],
  offline: ['M58 62H154', 'M62 117H150'],
}

const Bar = ({ id, d, width, color, dots, dotColor }: { id: string; d: string; width: number; color: string; dots: string; dotColor: string }) => (
  <g fill="none" strokeLinecap="round">
    <mask id={id} maskUnits="userSpaceOnUse" x="0" y="0" width="212" height="180"><path d={d} stroke="#fff" strokeWidth={width} /></mask>
    <path d={d} stroke={color} strokeWidth={width} />
    <path d={dots} fill={dotColor} mask={`url(#${id})`} />
  </g>
)

/** Heavy lids: interested, not amazed. `open` is how much of the circle shows. */
function Eye({ id, x, y, r, open, tilt, look }: { id: string; x: number; y: number; r: number; open: number; tilt: number; look: [number, number] }) {
  const lid = y - r + 2 * r * (1 - open)
  return (
    <g className="m-eye">
      <clipPath id={id}><rect x={x - 2 * r} y={lid} width={4 * r} height={3 * r} transform={`rotate(${tilt} ${x} ${lid})`} /></clipPath>
      <g clipPath={`url(#${id})`}>
        <circle cx={x} cy={y} r={r} fill={PAPER} />
        <circle className="m-look" cx={x + look[0]} cy={y + look[1]} r={r * 0.5} fill={INK} />
      </g>
    </g>
  )
}
const Shut = ({ x, y, r, bend }: { x: number; y: number; r: number; bend: number }) => (
  <path d={`M${x - r} ${y}q${r} ${bend} ${2 * r} 0`} fill="none" stroke={PAPER} strokeWidth="4.5" strokeLinecap="round" />
)

const Line = ({ d }: { d: string }) => <path d={d} fill="none" stroke={LINE} strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
const Shoe = ({ x, y, flip, turn = 0 }: { x: number; y: number; flip?: boolean; turn?: number }) => (
  <path transform={`translate(${x} ${y}) rotate(${turn}) scale(${flip ? -1 : 1} 1)`} d="M4 -7V5H-17C-17 -2 -10 -4 -4 -7Z" fill={LINE} stroke={LINE} strokeWidth="2" strokeLinejoin="round" />
)
const Cup = ({ x, y, steam }: { x: number; y: number; steam?: boolean }) => (
  <g transform={`translate(${x} ${y})`} strokeLinecap="round" strokeLinejoin="round">
    {steam && <g fill="none" stroke={LINE} strokeWidth="3"><path className="m-steam" d="M-4 -17q-5 -6 0 -12t0 -12" /><path className="m-steam m-steam-2" d="M5 -17q-5 -6 0 -12t0 -12" /></g>}
    <path d="M10 -6h4a5 5 0 0 1 0 11h-5" fill="none" stroke={LINE} strokeWidth="4" />
    <path d="M-11 -11H11L9 11H-9Z" fill={PAPER} stroke={LINE} strokeWidth="4" />
  </g>
)

function Face({ mood, id }: { mood: Mood; id: string }) {
  const [big, small] = [{ x: 88, y: 62, r: 17 }, { x: 130, y: 63, r: 12 }]
  switch (mood) {
    case 'idle': return <><Eye id={`${id}a`} {...big} open={0.8} tilt={-6} look={[3, 1]} /><Eye id={`${id}b`} {...small} open={0.72} tilt={4} look={[2, 1]} /></>
    case 'happy': return <><Eye id={`${id}a`} {...big} y={60} open={0.9} tilt={-8} look={[3, 0]} /><Shut {...small} y={63} bend={-13} /></>
    case 'oops': return <><Eye id={`${id}a`} {...big} x={82} y={57} open={0.8} tilt={-9} look={[6, 2]} /><Eye id={`${id}b`} {...small} x={128} y={68} open={0.82} tilt={12} look={[4, 0]} /></>
    case 'sleep': return <><Shut {...big} r={14} y={66} bend={7} /><Shut {...small} r={10} y={67} bend={5} /></>
    case 'offline': return <><Eye id={`${id}a`} {...big} open={0.62} tilt={0} look={[8, 2]} /><Eye id={`${id}b`} {...small} open={0.62} tilt={0} look={[6, 1]} /></>
  }
}
const mouths: Record<Mood, string> = {
  idle: 'M90 117Q108 124 126 112', happy: 'M80 112Q106 130 132 112', oops: 'M96 115L116 119', sleep: 'M100 118H114', offline: 'M96 117H118',
}

/**
 * Hamham («هم‌هم»), species unknown, mood dry. Its two halves are an equals sign: two different words,
 * two colors. Get an answer right and both halves turn the same color, because they mean the same.
 */
export function Mascot({ mood = 'idle', className }: { mood?: Mood; className?: string }) {
  const id = useId()
  const [top, bottom] = bars[mood]
  const hip = 'M50 110L20 120L45 130'
  return (
    <svg viewBox="0 0 212 180" className={`mascot ${className ?? ''}`} data-mood={mood} aria-hidden="true">
      <g>
        {mood === 'sleep' ? (
          <g><Line d="M146 120H160V168" /><Line d="M146 92H188V168" /><Shoe x={160} y={169} flip /><Shoe x={188} y={169} flip /></g>
        ) : mood === 'idle' ? (
          <g><Line d="M90 132L112 168" /><Line d="M122 132L100 168" /><Shoe x={100} y={169} /><Shoe x={112} y={169} flip /></g>
        ) : (
          <g><Line d="M88 130V168" /><Line d="M124 130V168" /><Shoe x={88} y={169} /><Shoe x={124} y={169} flip /></g>
        )}
        <g className="m-bottom">
          {mood !== 'sleep' && <Line d={mood === 'oops' ? 'M50 120L26 134L12 116' : hip} />}
          {mood === 'idle' && <><Line d="M164 114L190 130L193 108" /><Cup x={194} y={97} steam /></>}
          {mood === 'happy' && <><Line d="M164 110L192 96L190 66" /><Cup x={190} y={53} /></>}
          {mood === 'oops' && <Line d="M162 114L188 128L202 110" />}
          {mood === 'offline' && (
            <g>
              <path d="M193 104C214 124 170 132 186 150C196 160 206 158 210 172" fill="none" stroke={LINE} strokeWidth="3.5" strokeLinecap="round" />
              <Line d="M164 114L188 128L193 106" />
              <g fill={PAPER} stroke={LINE} strokeWidth="4" strokeLinejoin="round"><path d="M188 76V66M199 76V66" strokeLinecap="round" /><path d="M182 77H205V88Q205 99 193.5 99T182 88Z" /></g>
            </g>
          )}
          <Bar id={`${id}t`} d={bottom} width={38} color={BOTTOM} dots={BOTTOM_DOTS} dotColor="var(--m-bottom-dot)" />
          <path d={mouths[mood]} fill="none" stroke="var(--m-mouth)" strokeWidth="4.5" strokeLinecap="round" />
        </g>
        <g className="m-top">
          {/* A quiff made of opening quotation marks. */}
          <g className="m-tuft" fill={LINE}>
            {[0, 21].map((x) => <path key={x} transform={`translate(${x} ${x / 7})`} d="M126 40C120 26 126 13 140 10L142 15C137 17 135 20 135 23C142 23 146 28 145 33C144 38 139 41 134 40Z" />)}
          </g>
          <Bar id={`${id}s`} d={top} width={50} color={TOP} dots={TOP_DOTS} dotColor="var(--m-top-dot)" />
          <Face mood={mood} id={id} />
        </g>
        {mood === 'sleep' && (
          <g fill="var(--ink)" fontFamily="var(--font-en)" fontWeight="500">
            <text className="m-z" x="166" y="56" fontSize="24">z</text>
            <text className="m-z" x="182" y="36" fontSize="17" style={{ animationDelay: '.9s' }}>z</text>
          </g>
        )}
      </g>
    </svg>
  )
}
