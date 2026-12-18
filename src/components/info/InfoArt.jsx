/* Hand-drawn style SVG illustrations for the public info pages. Decorative only. */

const Backdrop = ({ id }) => (
  <>
    <defs>
      <linearGradient id={`${id}-bg`} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="rgba(var(--brand-blue-rgb), 0.18)" />
        <stop offset="1" stopColor="rgba(var(--brand-lilac-rgb), 0.16)" />
      </linearGradient>
    </defs>
    <rect x="8" y="8" width="304" height="244" rx="34" fill={`url(#${id}-bg)`} />
    <circle cx="268" cy="44" r="30" fill="rgba(var(--brand-orange-rgb), 0.14)" />
    <circle cx="46" cy="214" r="22" fill="rgba(var(--brand-green-rgb), 0.18)" />
    <g fill="var(--text-muted)" opacity="0.35">
      {[0, 1, 2, 3].map((r) => [0, 1, 2, 3].map((c) => (
        <circle key={`${r}-${c}`} cx={36 + c * 12} cy={36 + r * 12} r="1.6" />
      )))}
    </g>
  </>
)

export const ContactArt = () => (
  <svg viewBox="0 0 320 260" className="info-art" role="presentation" aria-hidden="true">
    <Backdrop id="contact" />
    {/* envelope */}
    <g className="info-art__float">
      <rect x="70" y="92" width="150" height="104" rx="14" fill="var(--surface-elevated)" stroke="var(--brand-blue)" strokeWidth="3" />
      <path d="M72 100 L145 152 L218 100" fill="none" stroke="var(--brand-blue)" strokeWidth="3" strokeLinejoin="round" />
      <path d="M72 192 L126 140 M218 192 L164 140" stroke="rgba(var(--brand-blue-rgb),0.45)" strokeWidth="2.5" />
      <circle cx="210" cy="98" r="15" fill="var(--brand-orange)" />
      <text x="210" y="103.5" textAnchor="middle" fontSize="15" fontWeight="800" fill="#fff" fontFamily="var(--font-heading)">1</text>
    </g>
    {/* chat bubbles */}
    <g className="info-art__float info-art__float--slow">
      <rect x="182" y="46" width="98" height="40" rx="14" fill="var(--brand-green)" />
      <path d="M200 84 l-6 14 l18 -12 z" fill="var(--brand-green)" />
      <rect x="196" y="58" width="56" height="6" rx="3" fill="#fff" opacity="0.9" />
      <rect x="196" y="70" width="36" height="6" rx="3" fill="#fff" opacity="0.7" />
    </g>
    <g className="info-art__float info-art__float--late">
      <rect x="34" y="150" width="78" height="34" rx="12" fill="var(--brand-lilac)" />
      <circle cx="56" cy="167" r="4" fill="#fff" className="info-art__dot" />
      <circle cx="73" cy="167" r="4" fill="#fff" className="info-art__dot info-art__dot--2" />
      <circle cx="90" cy="167" r="4" fill="#fff" className="info-art__dot info-art__dot--3" />
    </g>
    {/* paper plane trail */}
    <path d="M104 64 C 130 40, 150 70, 176 48" fill="none" stroke="var(--brand-orange)" strokeWidth="2" strokeDasharray="4 6" className="info-art__dash" />
    <path d="M88 70 l22 -10 l-8 20 l-4 -7 z" fill="var(--brand-orange)" />
  </svg>
)

export const PrivacyArt = () => (
  <svg viewBox="0 0 320 260" className="info-art" role="presentation" aria-hidden="true">
    <Backdrop id="privacy" />
    {/* data cards */}
    <g className="info-art__float info-art__float--slow">
      <rect x="36" y="66" width="84" height="52" rx="12" fill="var(--surface-elevated)" stroke="var(--border-soft)" />
      <circle cx="56" cy="86" r="9" fill="rgba(var(--brand-blue-rgb),0.35)" />
      <rect x="70" y="80" width="38" height="5" rx="2.5" fill="var(--text-muted)" opacity="0.5" />
      <rect x="70" y="90" width="26" height="5" rx="2.5" fill="var(--text-muted)" opacity="0.35" />
      <rect x="48" y="102" width="60" height="5" rx="2.5" fill="rgba(var(--brand-green-rgb),0.6)" />
    </g>
    <g className="info-art__float info-art__float--late">
      <rect x="208" y="150" width="82" height="52" rx="12" fill="var(--surface-elevated)" stroke="var(--border-soft)" />
      <rect x="220" y="164" width="12" height="26" rx="3" fill="rgba(var(--brand-orange-rgb),0.6)" />
      <rect x="238" y="172" width="12" height="18" rx="3" fill="rgba(var(--brand-blue-rgb),0.55)" />
      <rect x="256" y="160" width="12" height="30" rx="3" fill="rgba(var(--brand-green-rgb),0.6)" />
    </g>
    {/* shield */}
    <g className="info-art__float">
      <path d="M160 46 L222 70 V128 C222 168 194 196 160 212 C126 196 98 168 98 128 V70 Z" fill="var(--brand-blue)" />
      <path d="M160 60 L210 79 V128 C210 160 188 183 160 197 Z" fill="rgba(255,255,255,0.14)" />
      <rect x="138" y="122" width="44" height="36" rx="8" fill="#fff" />
      <path d="M146 122 V110 a14 14 0 0 1 28 0 V122" fill="none" stroke="#fff" strokeWidth="6" strokeLinecap="round" />
      <circle cx="160" cy="137" r="5" fill="var(--brand-blue)" />
      <rect x="158" y="139" width="4" height="10" rx="2" fill="var(--brand-blue)" />
    </g>
    <circle cx="160" cy="128" r="96" fill="none" stroke="rgba(var(--brand-blue-rgb),0.25)" strokeWidth="2" strokeDasharray="3 9" className="info-art__spin" />
  </svg>
)

export const TermsArt = () => (
  <svg viewBox="0 0 320 260" className="info-art" role="presentation" aria-hidden="true">
    <Backdrop id="terms" />
    {/* back sheet */}
    <rect x="112" y="40" width="128" height="166" rx="14" fill="rgba(var(--brand-lilac-rgb),0.35)" transform="rotate(7 176 123)" />
    {/* document */}
    <g className="info-art__float">
      <rect x="86" y="44" width="134" height="176" rx="14" fill="var(--surface-elevated)" stroke="var(--border-soft)" strokeWidth="1.5" />
      <rect x="104" y="64" width="70" height="8" rx="4" fill="var(--text-primary)" opacity="0.75" />
      {[0, 1, 2, 3].map((i) => (
        <g key={i} transform={`translate(0 ${i * 30})`}>
          <rect x="104" y="90" width="16" height="16" rx="5" fill={['var(--brand-blue)', 'var(--brand-orange)', 'var(--brand-green)', 'var(--brand-lilac)'][i]} />
          <path d="M108 98 l3.5 3.5 l6 -7" fill="none" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" className="info-art__check" style={{ animationDelay: `${0.5 + i * 0.25}s` }} />
          <rect x="128" y="92" width={[70, 56, 64, 48][i]} height="5" rx="2.5" fill="var(--text-muted)" opacity="0.5" />
          <rect x="128" y="101" width={[48, 60, 40, 54][i]} height="5" rx="2.5" fill="var(--text-muted)" opacity="0.3" />
        </g>
      ))}
    </g>
    {/* seal */}
    <g className="info-art__float info-art__float--late">
      <circle cx="232" cy="190" r="30" fill="var(--brand-orange)" />
      <circle cx="232" cy="190" r="22" fill="none" stroke="#fff" strokeWidth="2" strokeDasharray="3 4" />
      <path d="M222 190 l7 7 l13 -14" fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
    </g>
    {/* pen */}
    <g className="info-art__float info-art__float--slow" transform="rotate(-30 66 214)">
      <rect x="22" y="208" width="70" height="12" rx="6" fill="var(--brand-blue)" />
      <path d="M92 208 l14 6 l-14 6 z" fill="var(--text-primary)" opacity="0.7" />
      <rect x="34" y="208" width="6" height="12" fill="rgba(255,255,255,0.4)" />
    </g>
  </svg>
)
