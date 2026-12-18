import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { CheckCircle2, Download, X } from 'lucide-react'
import ElapsedTime from './ElapsedTime'

/*
 * Full-screen "your certificate is being prepared" experience.
 *
 * Honest by design: while the server renders the file there is no progress
 * we can measure, so the artwork loops and we show real elapsed time. Once
 * bytes arrive, the bar shows the real download progress.
 */

const QR_CELLS = [
  [0, 0], [1, 0], [2, 0], [4, 0], [0, 1], [2, 1], [3, 1], [0, 2], [1, 2], [2, 2], [4, 2],
  [1, 3], [3, 3], [4, 3], [0, 4], [2, 4], [3, 4], [4, 4],
]

const truncate = (value, max) => (value && value.length > max ? `${value.slice(0, max - 1)}…` : value)

const CertificateArt = ({ name, role, done }) => (
  <svg viewBox="0 0 340 230" className="cert-prep__art" aria-hidden="true">
    <defs>
      <linearGradient id="cert-prep-border" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" style={{ stopColor: 'var(--brand-blue)' }} />
        <stop offset="0.55" style={{ stopColor: 'var(--brand-lilac)' }} />
        <stop offset="1" style={{ stopColor: 'var(--brand-orange)' }} />
      </linearGradient>
      <clipPath id="cert-prep-name-clip">
        <rect className="cert-prep__name-clip" x="60" y="98" width="220" height="34" />
      </clipPath>
    </defs>

    {/* shadow + paper */}
    <ellipse cx="170" cy="214" rx="120" ry="9" className="cert-prep__shadow" />
    <g className="cert-prep__paper">
      <rect x="22" y="14" width="296" height="190" rx="10" className="cert-prep__sheet" />
      <rect x="34" y="26" width="272" height="166" rx="6" fill="none" stroke="url(#cert-prep-border)" strokeWidth="3.5" pathLength="1000" className="cert-prep__border" />
      <rect x="41" y="33" width="258" height="152" rx="4" fill="none" className="cert-prep__inner" strokeWidth="1" />

      {/* heading */}
      <text x="170" y="62" textAnchor="middle" className="cert-prep__kicker">CERTIFICATE OF COMPLETION</text>
      <rect x="128" y="72" width="84" height="3" rx="1.5" className="cert-prep__rule" />
      <text x="170" y="92" textAnchor="middle" className="cert-prep__small">This certifies that</text>

      {/* the learner's real name, "written" in */}
      <g clipPath="url(#cert-prep-name-clip)">
        <text x="170" y="122" textAnchor="middle" className="cert-prep__name">{truncate(name, 24) || 'Your name'}</text>
      </g>
      <text x="170" y="144" textAnchor="middle" className="cert-prep__small">has completed the learning path</text>
      <text x="170" y="161" textAnchor="middle" className="cert-prep__role">{truncate(role, 34) || 'Professional Learning Roadmap'}</text>

      {/* signature */}
      <path d="M58 172 C66 160 72 176 80 166 S94 158 100 170 S112 174 118 164" fill="none" className="cert-prep__signature" pathLength="100" />

      {/* QR code */}
      <g transform="translate(262 150)">
        {QR_CELLS.map(([x, y], index) => (
          <rect key={`${x}-${y}`} x={x * 5} y={y * 5} width="4.4" height="4.4" rx="0.8" className="cert-prep__qr" style={{ '--i': index }} />
        ))}
      </g>

      {/* seal */}
      <g className={`cert-prep__seal ${done ? 'is-done' : ''}`} transform="translate(170 196)">
        <path d="M-12 6 L-18 26 L-9 21 L-5 30 L0 10 Z" className="cert-prep__ribbon" />
        <path d="M12 6 L18 26 L9 21 L5 30 L0 10 Z" className="cert-prep__ribbon" />
        <circle r="17" className="cert-prep__seal-disc" />
        <circle r="12.5" fill="none" stroke="#fff" strokeOpacity="0.55" strokeWidth="1.2" strokeDasharray="2 2.4" />
        {done ? (
          <path d="M-6 0 L-1.5 4.5 L7 -4.5" fill="none" stroke="#fff" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
        ) : (
          <path d="M0 -8 L2.4 -2.5 L8.3 -2.5 L3.6 1.2 L5.3 7 L0 3.6 L-5.3 7 L-3.6 1.2 L-8.3 -2.5 L-2.4 -2.5 Z" fill="#fff" />
        )}
      </g>
    </g>

    {/* sparkles */}
    {[[18, 40, 'var(--brand-orange)'], [322, 60, 'var(--brand-blue)'], [300, 8, 'var(--brand-green)'], [40, 196, 'var(--brand-lilac)']].map(([x, y, color], index) => (
      <path
        key={index}
        d="M0 -7 L1.8 -1.8 L7 0 L1.8 1.8 L0 7 L-1.8 1.8 L-7 0 L-1.8 -1.8 Z"
        transform={`translate(${x} ${y})`}
        style={{ fill: color, animationDelay: `${index * -0.7}s` }}
        className="cert-prep__sparkle"
      />
    ))}
  </svg>
)

const formatBytes = (bytes) => (bytes >= 1048576 ? `${(bytes / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`)

/**
 * state: { phase: 'preparing' | 'downloading' | 'done', format, startedAt,
 *          loaded, total, name, role } or null to hide.
 */
const CertificatePreparing = ({ state, onCancel }) => {
  const reduceMotion = useReducedMotion()
  const [slow, setSlow] = useState(false)
  const phase = state?.phase
  const startedAt = state?.startedAt

  // A gentle reassurance after a long wait (real time, not invented progress).
  useEffect(() => {
    setSlow(false)
    if (phase !== 'preparing') return undefined
    const elapsed = Date.now() - (startedAt || Date.now())
    const timer = window.setTimeout(() => setSlow(true), Math.max(0, 20000 - elapsed))
    return () => window.clearTimeout(timer)
  }, [phase, startedAt])

  const format = (state?.format || 'pdf').toUpperCase()
  const percent = state?.total ? Math.min(100, Math.round((state.loaded / state.total) * 100)) : null

  // Portal to <body>: page wrappers use transforms that would trap z-index.
  return createPortal(
    <AnimatePresence>
      {state ? (
        <motion.div
          key="cert-prep"
          className="cert-prep-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: reduceMotion ? 0 : 0.25 }}
        >
          <motion.div
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="cert-prep-title"
            aria-describedby="cert-prep-desc"
            className={`cert-prep cert-prep--${phase}`}
            initial={reduceMotion ? false : { opacity: 0, y: 24, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reduceMotion ? undefined : { opacity: 0, y: 12, scale: 0.98 }}
            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
          >
            <CertificateArt name={state.name} role={state.role} done={phase === 'done'} />

            <div className="mt-2 text-center" aria-live="polite">
              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={phase}
                  initial={reduceMotion ? false : { opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={reduceMotion ? undefined : { opacity: 0, y: -6 }}
                  transition={{ duration: 0.2 }}
                >
                  {phase === 'done' ? (
                    <>
                      <h2 id="cert-prep-title" className="flex items-center justify-center gap-2 text-xl font-extrabold sm:text-2xl">
                        <CheckCircle2 size={24} style={{ color: 'var(--brand-green)' }} aria-hidden="true" />
                        Your certificate is ready!
                      </h2>
                      <p id="cert-prep-desc" className="mt-1.5 text-sm text-[var(--text-secondary)]">
                        The {format} has been saved to your downloads.
                      </p>
                    </>
                  ) : phase === 'downloading' ? (
                    <>
                      <h2 id="cert-prep-title" className="text-xl font-extrabold sm:text-2xl">Downloading your certificate</h2>
                      <p id="cert-prep-desc" className="mt-1.5 text-sm text-[var(--text-secondary)]">
                        {percent !== null
                          ? `${percent}% · ${formatBytes(state.loaded)} of ${formatBytes(state.total)}`
                          : `${formatBytes(state.loaded || 0)} received`}
                      </p>
                    </>
                  ) : (
                    <>
                      <h2 id="cert-prep-title" className="text-xl font-extrabold sm:text-2xl">Preparing your certificate</h2>
                      <p id="cert-prep-desc" className="mx-auto mt-1.5 max-w-sm text-sm leading-relaxed text-[var(--text-secondary)]">
                        {slow
                          ? 'Still working on it. High-resolution certificates can take up to a minute, so thanks for your patience.'
                          : `We're creating a high-quality ${format} with your verification QR code.`}
                      </p>
                    </>
                  )}
                </motion.div>
              </AnimatePresence>
            </div>

            {phase !== 'done' ? (
              <div className="mt-5">
                <div
                  className={`cert-prep__bar ${percent === null ? 'is-indeterminate' : ''}`}
                  role="progressbar"
                  aria-label={phase === 'downloading' ? 'Download progress' : 'Preparing certificate'}
                  aria-valuemin={percent === null ? undefined : 0}
                  aria-valuemax={percent === null ? undefined : 100}
                  aria-valuenow={percent === null ? undefined : percent}
                >
                  <span style={percent === null ? undefined : { width: `${percent}%` }} />
                </div>
                <div className="mt-3 flex items-center justify-between gap-3 text-xs font-bold text-[var(--text-muted)]">
                  <span className="inline-flex items-center gap-1.5">
                    <Download size={13} aria-hidden="true" />
                    {format} · <ElapsedTime startedAt={state.startedAt} running={phase !== 'done'} />
                  </span>
                  <button type="button" onClick={onCancel} className="inline-flex min-h-9 items-center gap-1 rounded-full px-3 text-[var(--text-secondary)] transition-colors hover:bg-[var(--surface-strong)] hover:text-[var(--text-primary)]">
                    <X size={14} aria-hidden="true" /> Cancel
                  </button>
                </div>
              </div>
            ) : null}
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>,
    document.body
  )
}

export default CertificatePreparing
