import { memo, useId, useMemo } from 'react'

/*
 * RoleArt: a hand-built SVG illustration for a job role, course or topic.
 *
 * - The motif comes from the role family (frontend, data, security, ...).
 * - The title (and optional seed) drives a deterministic variation: palette
 *   order, background shapes, chart values, node layout. Different roles always
 *   look different, and the same role always looks the same.
 * - Only the existing brand colours are used (CSS variables), so the art
 *   follows the design system and both light and dark themes.
 */

const BRAND = ['var(--brand-blue)', 'var(--brand-orange)', 'var(--brand-green)', 'var(--brand-lilac)']

const hashString = (value) => {
  let h = 2166136261
  for (let i = 0; i < value.length; i += 1) {
    h ^= value.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return h >>> 0
}

const seededRandom = (seed) => {
  let t = seed || 1
  return () => {
    t += 0x6d2b79f5
    let r = Math.imul(t ^ (t >>> 15), 1 | t)
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r)
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296
  }
}

const THEMES = [
  ['security', /secur|cyber|pentest|penetration|ethical hack|infosec|forensic|\bsoc\b/],
  ['ai', /\bai\b|a\.i\.|machine learning|\bml\b|deep learning|\bnlp\b|\bllm|prompt eng|computer vision|artificial intell|data scien/],
  ['data', /data|analyst|analytics|\bbi\b|business intell|statistic|\bsql\b|tableau|power ?bi|excel/],
  ['mobile', /mobile|android|\bios\b|flutter|react native|swift|kotlin/],
  ['game', /game|unity|unreal/],
  ['devops', /devops|cloud|\bsre\b|site reliab|\baws\b|azure|\bgcp\b|infrastructure|platform eng|kubernetes|docker|network|system admin|sysadmin/],
  ['design', /design|\bux\b|\bui\b|ui\/|graphic|illustrat|figma|animator|motion|creative/],
  ['qa', /\bqa\b|quality assur|tester|testing|test automation|\bsdet\b/],
  ['fullstack', /full.?stack|\bmern\b|\bmean\b|software eng|software dev|web app/],
  ['frontend', /front.?end|web dev|web design|react|angular|vue|javascript|typescript|html|css|wordpress|next\.?js/],
  ['backend', /back.?end|\bapi\b|node|laravel|\bphp\b|django|flask|python|java\b|\.net|c#|golang|\bgo\b|ruby|rust|developer|programmer|engineer|coding|programming/],
  ['marketing', /market|\bseo\b|social media|brand|growth|advertis|copywrit|digital media|e-?commerce|sales/],
  ['finance', /financ|account|bank|invest|audit|\btax|econom|actuar|bookkeep/],
  ['health', /health|nurs|medic|doctor|pharma|clinic|care\b|dental|therap/],
  ['education', /teach|tutor|educat|instructor|trainer|writer|writing|content|research|journal|language|english/],
  ['product', /product|project|manager|management|scrum|agile|business|consult|operation|\bhr\b|human resource|recruit|entrepreneur|startup|admin/],
]

export const detectArtTheme = (title = '') => {
  const text = String(title).toLowerCase()
  return (THEMES.find(([, pattern]) => pattern.test(text)) || ['path'])[0]
}

/* ------------------------------------------------------------------ */
/* Motifs. Each draws inside a 200 x 140 box.                          */
/* p = { a, b, c, d (palette), r (seeded random), id (unique prefix) } */
/* ------------------------------------------------------------------ */

const ink = 'var(--art-ink)'
const panel = 'var(--art-panel)'
const soft = { fill: ink, opacity: 0.16 }

const Panel = ({ x, y, w, h, rx = 12 }) => (
  <rect x={x} y={y} width={w} height={h} rx={rx} style={{ fill: panel, filter: 'drop-shadow(0 6px 10px rgba(27,36,48,0.14))' }} />
)

const Frontend = ({ a, b, c, d, r }) => {
  const heroW = 80 + Math.round(r() * 30)
  return (
    <g>
      <Panel x={0} y={10} w={186} h={126} />
      <rect x={0} y={10} width={186} height={24} rx={12} style={{ fill: a, opacity: 0.16 }} />
      {[b, c, d].map((fill, i) => <circle key={i} cx={14 + i * 11} cy={22} r={3.6} style={{ fill }} />)}
      <rect x={52} y={17} width={100} height={10} rx={5} style={soft} />
      <rect x={14} y={46} width={heroW} height={12} rx={6} style={{ fill: a }} />
      <rect x={14} y={66} width={heroW - 18} height={7} rx={3.5} style={soft} />
      <rect x={14} y={79} width={heroW - 34} height={7} rx={3.5} style={soft} />
      <rect x={14} y={98} width={46} height={16} rx={8} style={{ fill: b }} />
      <rect x={126} y={46} width={48} height={70} rx={9} style={{ fill: c, opacity: 0.22 }} />
      <circle cx={140} cy={64} r={6} style={{ fill: b, opacity: 0.9 }} />
      <path d="M128 112 L146 86 L158 100 L166 92 L174 112 Z" style={{ fill: c }} />
      <g className="art-float" style={{ animationDelay: '-1.2s' }}>
        <circle cx={-4} cy={118} r={20} style={{ fill: b }} />
        <path d="M-11 112 L-18 118 L-11 124 M3 112 L10 118 L3 124 M-2 109 L-6 127" fill="none" stroke="#fff" strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round" />
      </g>
    </g>
  )
}

const Backend = ({ a, b, c, d }) => {
  const units = 3
  return (
    <g>
      {Array.from({ length: units }, (_, i) => {
        const y = 12 + i * 40
        return (
          <g key={i}>
            <Panel x={16} y={y} w={132} h={32} rx={9} />
            <rect x={28} y={y + 13} width={44} height={6} rx={3} style={soft} />
            <rect x={78} y={y + 13} width={22} height={6} rx={3} style={soft} />
            <circle cx={120} cy={y + 16} r={4} style={{ fill: i === 1 ? b : c }} className={i === 1 ? 'art-blink' : undefined} />
            <circle cx={134} cy={y + 16} r={4} style={{ fill: a, opacity: 0.7 }} />
          </g>
        )
      })}
      <path d="M148 28 C170 28 170 70 186 70" fill="none" style={{ stroke: a }} strokeWidth={3} strokeDasharray="5 5" className="art-dash" />
      <g className="art-float">
        <ellipse cx={186} cy={74} rx={20} ry={7} style={{ fill: d }} />
        <rect x={166} y={74} width={40} height={36} style={{ fill: d }} />
        <ellipse cx={186} cy={110} rx={20} ry={7} style={{ fill: d }} />
        <ellipse cx={186} cy={74} rx={20} ry={7} style={{ fill: '#fff', opacity: 0.35 }} />
        <path d="M166 90 Q186 98 206 90" fill="none" stroke="#fff" strokeOpacity={0.45} strokeWidth={2} />
      </g>
    </g>
  )
}

const FullStack = (p) => (
  <g>
    <g transform="translate(0 0) scale(0.62)"><Frontend {...p} /></g>
    <g transform="translate(92 38) scale(0.72)"><Backend {...p} /></g>
    <path d="M70 92 C70 120 100 124 118 112" fill="none" style={{ stroke: p.b }} strokeWidth={3} strokeLinecap="round" strokeDasharray="2 7" className="art-dash" />
  </g>
)

const Data = ({ a, b, c, d, r }) => {
  const bars = 5 + Math.floor(r() * 3)
  const heights = Array.from({ length: bars }, () => 18 + Math.round(r() * 50))
  const points = heights.map((h, i) => `${18 + i * (110 / bars) + 8},${118 - h - 10 - r() * 8}`).join(' ')
  const donut = 0.35 + r() * 0.45
  return (
    <g>
      <Panel x={0} y={6} w={196} h={130} />
      <rect x={14} y={18} width={60} height={8} rx={4} style={soft} />
      {heights.map((h, i) => (
        <rect key={i} x={18 + i * (110 / bars)} y={122 - h} width={110 / bars - 6} height={h} rx={4}
          style={{ fill: i % 3 === 0 ? a : i % 3 === 1 ? c : d, opacity: 0.9, transformOrigin: `0 122px` }} className="art-grow" />
      ))}
      <polyline points={points} fill="none" style={{ stroke: b }} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" />
      <line x1={14} y1={123} x2={132} y2={123} style={{ stroke: ink, opacity: 0.25 }} strokeWidth={2} />
      <circle cx={164} cy={52} r={20} fill="none" style={{ stroke: ink, opacity: 0.14 }} strokeWidth={9} />
      <circle cx={164} cy={52} r={20} fill="none" style={{ stroke: a }} strokeWidth={9} strokeDasharray={`${donut * 125.6} 200`} transform="rotate(-90 164 52)" strokeLinecap="round" />
      <rect x={146} y={88} width={36} height={7} rx={3.5} style={{ fill: c }} />
      <rect x={146} y={102} width={26} height={7} rx={3.5} style={soft} />
    </g>
  )
}

const AiNet = ({ a, b, c, d, r }) => {
  const layers = [3, 4, 3]
  const nodes = layers.map((count, li) => Array.from({ length: count }, (_, ni) => ({
    x: 22 + li * 78 + (r() - 0.5) * 8,
    y: 70 + (ni - (count - 1) / 2) * 34 + (r() - 0.5) * 6,
  })))
  const colors = [a, b, c, d]
  return (
    <g>
      {nodes.slice(0, -1).map((layer, li) => layer.flatMap((from, fi) => nodes[li + 1].map((to, ti) => (
        <line key={`${li}-${fi}-${ti}`} x1={from.x} y1={from.y} x2={to.x} y2={to.y} style={{ stroke: ink, opacity: 0.18 }} strokeWidth={1.6} />
      ))))}
      <path d={`M${nodes[0][1].x} ${nodes[0][1].y} L${nodes[1][2].x} ${nodes[1][2].y} L${nodes[2][1].x} ${nodes[2][1].y}`} fill="none" style={{ stroke: b }} strokeWidth={3} className="art-dash" strokeDasharray="6 6" />
      {nodes.flat().map((node, i) => (
        <g key={i}>
          <circle cx={node.x} cy={node.y} r={10} style={{ fill: panel, filter: 'drop-shadow(0 3px 5px rgba(27,36,48,0.16))' }} />
          <circle cx={node.x} cy={node.y} r={5.5} style={{ fill: colors[i % 4] }} className={i % 4 === 1 ? 'art-blink' : undefined} />
        </g>
      ))}
      <g className="art-float" style={{ animationDelay: '-2s' }}>
        <rect x={164} y={-4} width={34} height={34} rx={8} style={{ fill: a }} />
        <rect x={172} y={4} width={18} height={18} rx={4} fill="none" stroke="#fff" strokeWidth={2.4} />
        {[0, 1, 2].map((i) => <g key={i}><line x1={160} y1={6 + i * 7} x2={164} y2={6 + i * 7} style={{ stroke: a }} strokeWidth={2} /><line x1={198} y1={6 + i * 7} x2={202} y2={6 + i * 7} style={{ stroke: a }} strokeWidth={2} /></g>)}
      </g>
    </g>
  )
}

const Mobile = ({ a, b, c, d }) => (
  <g>
    <rect x={62} y={0} width={78} height={140} rx={16} style={{ fill: 'var(--brand-charcoal)' }} />
    <rect x={67} y={6} width={68} height={128} rx={12} style={{ fill: panel }} />
    <rect x={88} y={10} width={26} height={5} rx={2.5} style={soft} />
    <rect x={74} y={24} width={54} height={30} rx={8} style={{ fill: a }} />
    {[0, 1, 2].map((i) => (
      <g key={i}>
        <circle cx={82} cy={68 + i * 20} r={6} style={{ fill: [b, c, d][i] }} />
        <rect x={93} y={65 + i * 20} width={34 - i * 6} height={6} rx={3} style={soft} />
      </g>
    ))}
    <g className="art-float">
      <rect x={0} y={34} width={56} height={30} rx={10} style={{ fill: panel, filter: 'drop-shadow(0 6px 10px rgba(27,36,48,0.14))' }} />
      <circle cx={14} cy={49} r={6} style={{ fill: b }} />
      <rect x={24} y={45} width={24} height={4} rx={2} style={soft} />
      <rect x={24} y={52} width={16} height={4} rx={2} style={soft} />
    </g>
    <g className="art-float" style={{ animationDelay: '-2.5s' }}>
      <circle cx={170} cy={96} r={18} style={{ fill: c }} />
      <path d="M170 104 C160 96 162 88 167 88 C169 88 170 90 170 91 C170 90 171 88 173 88 C178 88 180 96 170 104 Z" fill="#fff" />
    </g>
  </g>
)

const Design = ({ a, b, c, d, r }) => {
  const k = 20 + r() * 20
  return (
    <g>
      <Panel x={0} y={8} w={170} h={126} />
      <path d={`M24 108 C${60 - k} 20, ${110 + k} 140, 150 40`} fill="none" style={{ stroke: a }} strokeWidth={5} strokeLinecap="round" className="art-draw" />
      <line x1={24} y1={108} x2={60 - k} y2={20} style={{ stroke: ink, opacity: 0.3 }} strokeWidth={1.5} />
      <line x1={150} y1={40} x2={110 + k} y2={140} style={{ stroke: ink, opacity: 0.3 }} strokeWidth={1.5} />
      {[[24, 108], [150, 40]].map(([x, y]) => <rect key={x} x={x - 5} y={y - 5} width={10} height={10} rx={2} style={{ fill: panel, stroke: a }} strokeWidth={2.5} />)}
      {[[60 - k, 20], [110 + k, 140]].map(([x, y]) => <circle key={x} cx={x} cy={y} r={4} style={{ fill: b }} />)}
      {[a, b, c, d].map((fill, i) => <circle key={i} cx={182} cy={30 + i * 24} r={9} style={{ fill }} className="art-float" />)}
      <g className="art-float" style={{ animationDelay: '-1.5s' }} transform="translate(126 82) rotate(35)">
        <path d="M0 0 L12 0 L12 30 L6 42 L0 30 Z" style={{ fill: 'var(--brand-charcoal)' }} />
        <circle cx={6} cy={30} r={2.4} fill="#fff" />
      </g>
    </g>
  )
}

const DevOps = ({ a, b, c, d }) => (
  <g>
    <path d="M40 72 C18 72 14 44 36 40 C38 18 68 12 80 30 C92 14 124 22 122 44 C144 44 146 72 124 72 Z"
      style={{ fill: panel, filter: 'drop-shadow(0 6px 10px rgba(27,36,48,0.14))' }} transform="translate(26 -6)" />
    <path d="M60 104 C60 86 92 86 100 104 C108 122 140 122 140 104 C140 86 108 86 100 104 C92 122 60 122 60 104 Z"
      fill="none" style={{ stroke: a }} strokeWidth={6} strokeLinecap="round" strokeDasharray="10 8" className="art-dash" />
    <circle cx={80} cy={104} r={5} style={{ fill: b }} />
    <circle cx={120} cy={104} r={5} style={{ fill: c }} />
    <g className="art-spin" style={{ transformOrigin: '172px 54px' }}>
      <circle cx={172} cy={54} r={16} style={{ fill: d }} />
      {Array.from({ length: 8 }, (_, i) => <rect key={i} x={169} y={32} width={6} height={10} rx={2} style={{ fill: d }} transform={`rotate(${i * 45} 172 54)`} />)}
      <circle cx={172} cy={54} r={6} style={{ fill: panel }} />
    </g>
    <path d="M70 38 L82 50 L104 28" fill="none" style={{ stroke: c }} strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" transform="translate(16 2)" />
  </g>
)

const Security = ({ a, b, c, id }) => (
  <g>
    <defs>
      <linearGradient id={`${id}-shield`} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" style={{ stopColor: a }} />
        <stop offset="1" style={{ stopColor: 'var(--brand-lilac)' }} />
      </linearGradient>
    </defs>
    <path d="M100 4 L148 22 L148 66 C148 98 126 122 100 134 C74 122 52 98 52 66 L52 22 Z" fill={`url(#${id}-shield)`} style={{ filter: 'drop-shadow(0 8px 14px rgba(27,36,48,0.18))' }} />
    <rect x={84} y={64} width={32} height={26} rx={5} fill="#fff" />
    <path d="M90 64 L90 56 C90 44 110 44 110 56 L110 64" fill="none" stroke="#fff" strokeWidth={5} strokeLinecap="round" />
    <circle cx={100} cy={75} r={3.6} style={{ fill: a }} />
    <rect x={98.5} y={75} width={3} height={8} rx={1.5} style={{ fill: a }} />
    <rect x={40} y={40} width={120} height={3} rx={1.5} style={{ fill: b, opacity: 0.8 }} className="art-scan" />
    <g className="art-float">
      <circle cx={160} cy={112} r={14} style={{ fill: c }} />
      <path d="M153 112 L158 117 L167 107" fill="none" stroke="#fff" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" />
    </g>
    {[0, 1, 2].map((i) => <rect key={i} x={4} y={30 + i * 16} width={30 - i * 6} height={6} rx={3} style={soft} />)}
  </g>
)

const QA = ({ a, b, c }) => (
  <g>
    <Panel x={10} y={6} w={150} h={128} />
    {[0, 1, 2, 3].map((i) => {
      const y = 22 + i * 28
      const done = i !== 2
      return (
        <g key={i}>
          <rect x={26} y={y} width={18} height={18} rx={5} style={done ? { fill: c } : { fill: 'none', stroke: ink, opacity: 0.4 }} strokeWidth={2} />
          {done ? <path d={`M30 ${y + 9} L34 ${y + 13} L41 ${y + 5}`} fill="none" stroke="#fff" strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round" /> : null}
          <rect x={54} y={y + 5} width={70 - i * 8} height={8} rx={4} style={soft} />
        </g>
      )
    })}
    <g className="art-float" transform="translate(166 84)">
      <ellipse cx={0} cy={0} rx={14} ry={18} style={{ fill: b }} />
      <circle cx={0} cy={-20} r={8} style={{ fill: b }} />
      {[-8, 0, 8].map((y) => <g key={y}><line x1={-14} y1={y} x2={-24} y2={y - 4} style={{ stroke: b }} strokeWidth={3} strokeLinecap="round" /><line x1={14} y1={y} x2={24} y2={y - 4} style={{ stroke: b }} strokeWidth={3} strokeLinecap="round" /></g>)}
      <line x1={0} y1={-12} x2={0} y2={18} stroke="#fff" strokeOpacity={0.5} strokeWidth={2} />
    </g>
    <circle cx={166} cy={84} r={34} fill="none" style={{ stroke: a }} strokeWidth={4} />
    <line x1={190} y1={108} x2={202} y2={122} style={{ stroke: a }} strokeWidth={7} strokeLinecap="round" />
  </g>
)

const Game = ({ a, b, c, d }) => (
  <g>
    <path d="M40 50 C20 50 8 110 30 122 C46 130 56 104 70 98 L130 98 C144 104 154 130 170 122 C192 110 180 50 160 50 Z"
      style={{ fill: panel, filter: 'drop-shadow(0 8px 14px rgba(27,36,48,0.16))' }} />
    <rect x={44} y={66} width={10} height={30} rx={3} style={{ fill: 'var(--brand-charcoal)' }} />
    <rect x={34} y={76} width={30} height={10} rx={3} style={{ fill: 'var(--brand-charcoal)' }} />
    {[[150, 70, a], [164, 82, b], [136, 82, c], [150, 94, d]].map(([x, y, fill]) => <circle key={`${x}${y}`} cx={x} cy={y} r={6.5} style={{ fill }} />)}
    <g className="art-float">
      {[0, 1, 2].map((i) => <path key={i} d="M0 -9 L2.6 -2.6 L9 0 L2.6 2.6 L0 9 L-2.6 2.6 L-9 0 L-2.6 -2.6 Z" transform={`translate(${70 + i * 30} ${20 + (i % 2) * 10})`} style={{ fill: [b, a, c][i] }} />)}
    </g>
  </g>
)

const Marketing = ({ a, b, c, r }) => {
  const bars = [0.4, 0.6, 0.75, 1].map((v) => v * (0.85 + r() * 0.15))
  return (
    <g>
      <g transform="translate(6 30)">
        <path d="M0 26 L0 54 L16 54 L22 80 L36 80 L30 54 L36 54 L84 80 L84 0 L36 26 Z" style={{ fill: b }} />
        <rect x={84} y={14} width={8} height={52} rx={4} style={{ fill: b }} />
        {[0, 1, 2].map((i) => <path key={i} d={`M${102 + i * 12} ${18 - i * 6} Q${114 + i * 14} 40 ${102 + i * 12} ${62 + i * 6}`} fill="none" style={{ stroke: a, opacity: 1 - i * 0.25 }} strokeWidth={4} strokeLinecap="round" className="art-blink" />)}
      </g>
      <Panel x={142} y={44} w={58} h={86} rx={10} />
      {bars.map((h, i) => <rect key={i} x={150 + i * 12} y={120 - h * 60} width={8} height={h * 60} rx={3} style={{ fill: i === 3 ? c : a, opacity: i === 3 ? 1 : 0.55 }} className="art-grow" />)}
      <path d="M150 64 L184 50 M176 48 L186 49 L182 58" fill="none" style={{ stroke: c }} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" />
    </g>
  )
}

const Finance = ({ a, b, c, r }) => {
  const stacks = [3 + Math.floor(r() * 2), 5 + Math.floor(r() * 2), 4]
  return (
    <g>
      {stacks.map((count, s) => (
        <g key={s} transform={`translate(${14 + s * 40} 0)`}>
          {Array.from({ length: count }, (_, i) => (
            <g key={i}>
              <ellipse cx={16} cy={124 - i * 9} rx={16} ry={6} style={{ fill: s === 1 ? b : c }} />
              <ellipse cx={16} cy={121 - i * 9} rx={16} ry={6} style={{ fill: s === 1 ? b : c }} />
              <ellipse cx={16} cy={121 - i * 9} rx={11} ry={3.5} fill="#fff" fillOpacity={0.3} />
            </g>
          ))}
        </g>
      ))}
      <Panel x={126} y={10} w={74} h={70} rx={10} />
      <polyline points="136,66 152,52 164,58 188,26" fill="none" style={{ stroke: a }} strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" className="art-draw" />
      <path d="M178 24 L190 24 L190 36" fill="none" style={{ stroke: a }} strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" />
    </g>
  )
}

const Product = ({ a, b, c, d, r }) => (
  <g>
    <Panel x={0} y={6} w={196} h={130} />
    {[0, 1, 2].map((col) => (
      <g key={col}>
        <rect x={12 + col * 62} y={18} width={34} height={7} rx={3.5} style={soft} />
        {Array.from({ length: 3 - (col === 2 ? 1 : 0) - (r() > 0.6 ? 1 : 0) }, (_, i) => (
          <g key={i} className={col === 1 && i === 0 ? 'art-float' : undefined}>
            <rect x={10 + col * 62} y={32 + i * 32} width={52} height={26} rx={7} style={{ fill: panel, stroke: ink, strokeOpacity: 0.12 }} />
            <rect x={10 + col * 62} y={32 + i * 32} width={5} height={26} rx={2.5} style={{ fill: [a, b, c][col] }} />
            <rect x={20 + col * 62} y={39 + i * 32} width={34} height={5} rx={2.5} style={soft} />
            <circle cx={52 + col * 62} cy={50 + i * 32} r={4} style={{ fill: [d, a, b][i % 3] }} />
          </g>
        ))}
      </g>
    ))}
  </g>
)

const Education = ({ a, b, c }) => (
  <g>
    <path d="M100 40 C80 28 44 26 16 34 L16 124 C44 116 80 118 100 130 Z" style={{ fill: panel, filter: 'drop-shadow(0 6px 10px rgba(27,36,48,0.14))' }} />
    <path d="M100 40 C120 28 156 26 184 34 L184 124 C156 116 120 118 100 130 Z" style={{ fill: panel, filter: 'drop-shadow(0 6px 10px rgba(27,36,48,0.14))' }} />
    <line x1={100} y1={40} x2={100} y2={130} style={{ stroke: ink, opacity: 0.2 }} strokeWidth={2} />
    {[0, 1, 2, 3].map((i) => <rect key={i} x={30} y={52 + i * 15} width={56 - (i % 2) * 14} height={6} rx={3} style={i === 0 ? { fill: a } : soft} />)}
    {[0, 1, 2].map((i) => <rect key={i} x={114} y={52 + i * 15} width={54 - (i % 2) * 16} height={6} rx={3} style={soft} />)}
    <g className="art-float" transform="translate(118 2)">
      <path d="M0 16 L32 4 L64 16 L32 28 Z" style={{ fill: 'var(--brand-charcoal)' }} />
      <path d="M12 21 L12 32 C20 38 44 38 52 32 L52 21 L32 28 Z" style={{ fill: 'var(--brand-charcoal)' }} />
      <line x1={58} y1={18} x2={58} y2={34} style={{ stroke: b }} strokeWidth={2.5} />
      <circle cx={58} cy={36} r={3.5} style={{ fill: b }} />
    </g>
    <rect x={116} y={98} width={40} height={6} rx={3} style={{ fill: c }} />
  </g>
)

const Health = ({ a, b, c }) => (
  <g>
    <path d="M100 128 C40 92 30 60 46 40 C60 22 88 26 100 46 C112 26 140 22 154 40 C170 60 160 92 100 128 Z" style={{ fill: b, filter: 'drop-shadow(0 8px 14px rgba(27,36,48,0.16))' }} />
    <polyline points="20,78 64,78 76,56 90,100 104,64 114,78 180,78" fill="none" stroke="#fff" strokeWidth={5} strokeLinecap="round" strokeLinejoin="round" className="art-draw" />
    <polyline points="0,78 20,78" fill="none" style={{ stroke: a }} strokeWidth={4} strokeLinecap="round" />
    <polyline points="180,78 200,78" fill="none" style={{ stroke: a }} strokeWidth={4} strokeLinecap="round" />
    <g className="art-float">
      <rect x={160} y={8} width={34} height={34} rx={9} style={{ fill: c }} />
      <path d="M177 16 L177 34 M168 25 L186 25" stroke="#fff" strokeWidth={5} strokeLinecap="round" />
    </g>
  </g>
)

const Path = ({ a, b, c, d, r }) => {
  const peak = 70 + r() * 50
  return (
    <g>
      <circle cx={170} cy={24} r={14} style={{ fill: b }} className="art-float" />
      <path d={`M-10 140 L${peak - 60} 60 L${peak - 20} 100 L${peak + 30} 20 L230 140 Z`} style={{ fill: d, opacity: 0.55 }} />
      <path d={`M-10 140 L40 90 L80 120 L130 70 L230 140 Z`} style={{ fill: c, opacity: 0.75 }} />
      <path d={`M20 140 C40 120 90 130 100 112 C112 92 70 86 ${peak + 6} 56 C${peak + 18} 44 ${peak + 26} 36 ${peak + 30} 26`}
        fill="none" stroke="#fff" strokeWidth={3.5} strokeDasharray="3 7" strokeLinecap="round" className="art-dash" />
      <line x1={peak + 30} y1={22} x2={peak + 30} y2={-2} style={{ stroke: 'var(--brand-charcoal)' }} strokeWidth={3} />
      <path d={`M${peak + 31} -2 L${peak + 52} 5 L${peak + 31} 12 Z`} style={{ fill: a }} />
    </g>
  )
}

const MOTIFS = {
  frontend: Frontend, backend: Backend, fullstack: FullStack, data: Data, ai: AiNet, mobile: Mobile,
  design: Design, devops: DevOps, security: Security, qa: QA, game: Game, marketing: Marketing,
  finance: Finance, product: Product, education: Education, health: Health, path: Path,
}

const DECOR = ['circle', 'ring', 'plus', 'square']

const RoleArt = ({ title = '', seed = '', theme: forcedTheme, className = '', label }) => {
  const rawId = useId()
  const id = `art${rawId.replace(/[^a-zA-Z0-9]/g, '')}`

  const scene = useMemo(() => {
    const theme = forcedTheme || detectArtTheme(title)
    const base = hashString(`${String(title).trim().toLowerCase()}|${seed}`)
    const r = seededRandom(base)
    const shift = base % 4
    const palette = BRAND.map((_, i) => BRAND[(i + shift) % 4])
    const blobs = Array.from({ length: 3 }, (_, i) => ({
      cx: [40, 290, 160][i] + (r() - 0.5) * 60,
      cy: [30, 150, -10][i] + (r() - 0.5) * 40,
      rr: 50 + r() * 45,
      color: palette[i],
    }))
    const decor = Array.from({ length: 5 }, (_, i) => ({
      kind: DECOR[Math.floor(r() * DECOR.length)],
      x: i % 2 === 0 ? 12 + r() * 46 : 262 + r() * 46,
      y: 16 + r() * 148,
      size: 4 + r() * 5,
      color: palette[(i + 1) % 4],
      delay: -r() * 6,
    }))
    const motifRandom = seededRandom(base ^ 0x9e3779b9)
    return { theme, palette, blobs, decor, dx: Math.round((r() - 0.5) * 24), motifRandom }
  }, [title, seed, forcedTheme])

  const Motif = MOTIFS[scene.theme] || Path
  const [a, b, c, d] = scene.palette

  return (
    <svg
      viewBox="0 0 320 180"
      preserveAspectRatio="xMidYMid slice"
      className={`role-art ${className}`.trim()}
      role={label ? 'img' : undefined}
      aria-label={label || undefined}
      aria-hidden={label ? undefined : true}
      focusable="false"
    >
      <defs>
        {scene.blobs.map((blob, i) => (
          <radialGradient key={i} id={`${id}-blob${i}`}>
            <stop offset="0" style={{ stopColor: blob.color, stopOpacity: 0.42 }} />
            <stop offset="1" style={{ stopColor: blob.color, stopOpacity: 0 }} />
          </radialGradient>
        ))}
        <pattern id={`${id}-dots`} width="16" height="16" patternUnits="userSpaceOnUse">
          <circle cx="2" cy="2" r="1.1" style={{ fill: ink, opacity: 0.16 }} />
        </pattern>
      </defs>
      <rect width="320" height="180" style={{ fill: 'var(--art-bg)' }} />
      {scene.blobs.map((blob, i) => <circle key={i} cx={blob.cx} cy={blob.cy} r={blob.rr} fill={`url(#${id}-blob${i})`} />)}
      <rect width="320" height="180" fill={`url(#${id}-dots)`} />
      {scene.decor.map((item, i) => {
        const style = { animationDelay: `${item.delay}s` }
        if (item.kind === 'circle') return <circle key={i} className="art-float" style={{ ...style, fill: item.color, opacity: 0.7 }} cx={item.x} cy={item.y} r={item.size / 1.6} />
        if (item.kind === 'ring') return <circle key={i} className="art-float" style={{ ...style, stroke: item.color, opacity: 0.8 }} fill="none" strokeWidth={2} cx={item.x} cy={item.y} r={item.size / 1.3} />
        if (item.kind === 'plus') return <path key={i} className="art-float" style={{ ...style, stroke: item.color }} strokeWidth={2.4} strokeLinecap="round" d={`M${item.x - item.size / 1.5} ${item.y} h${item.size * 1.33} M${item.x} ${item.y - item.size / 1.5} v${item.size * 1.33}`} />
        return <rect key={i} className="art-float" style={{ ...style, fill: item.color, opacity: 0.55 }} x={item.x} y={item.y} width={item.size} height={item.size} rx={2} transform={`rotate(20 ${item.x} ${item.y})`} />
      })}
      <g className="role-art__motif" transform={`translate(${60 + scene.dx} 22)`}>
        <Motif a={a} b={b} c={c} d={d} r={scene.motifRandom} id={id} />
      </g>
    </svg>
  )
}

export default memo(RoleArt)
