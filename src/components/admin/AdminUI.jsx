import { useEffect, useId, useRef, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { AlertTriangle, X } from 'lucide-react'
import AnimatedNumber from '../AnimatedNumber'
import { Skeleton } from '../Skeleton'

/* Brand tints (see experience.css) — Tailwind can't add alpha to var() colours. */
export const TONES = {
  blue: 'ns-tint-blue',
  green: 'ns-tint-green',
  orange: 'ns-tint-orange',
  lilac: 'ns-tint-lilac',
}

export const listItem = {
  hidden: { opacity: 0, y: 12 },
  visible: (index = 0) => ({ opacity: 1, y: 0, transition: { delay: Math.min(index, 12) * 0.04, duration: 0.35, ease: 'easeOut' } }),
}

/* ------------------------------------------------------------------ */

export const AdminSectionHeader = ({ icon: Icon, title, description, actions, tone = 'blue', className = 'mb-6' }) => (
  <div className={`${className} flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between`}>
    <div className="flex items-start gap-4">
      {Icon ? (
        <span className={`admin-header-icon ${TONES[tone] || TONES.blue}`} aria-hidden="true">
          <Icon size={22} />
        </span>
      ) : null}
      <div>
        <h2 className="text-2xl font-bold">{title}</h2>
        {description ? <p className="mt-1 text-sm leading-6 text-[var(--text-secondary)]">{description}</p> : null}
      </div>
    </div>
    {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
  </div>
)

/* ------------------------------------------------------------------ */

export const AdminStatCard = ({ icon: Icon, label, value, tone = 'blue', index = 0, detail }) => {
  const reduceMotion = useReducedMotion()
  const numeric = Number.isFinite(Number(value))
  return (
    <motion.div
      className={`admin-stat admin-stat--${tone}`}
      initial={reduceMotion ? false : { opacity: 0, y: 16, scale: 0.97 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ delay: index * 0.05, duration: 0.4, ease: 'easeOut' }}
      whileHover={reduceMotion ? undefined : { y: -4 }}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm font-semibold text-[var(--text-muted)]">{label}</p>
          <p className="mt-2 text-3xl font-extrabold">
            {numeric ? <AnimatedNumber value={value} /> : value}
          </p>
          {detail ? <p className="mt-1 text-xs text-[var(--text-secondary)]">{detail}</p> : null}
        </div>
        <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl ${TONES[tone] || TONES.blue}`}>
          <Icon size={20} />
        </span>
      </div>
    </motion.div>
  )
}

/* ------------------------------------------------------------------ */

const STATUS_STYLES = {
  published: 'admin-badge--green',
  active: 'admin-badge--green',
  valid: 'admin-badge--green',
  completed: 'admin-badge--green',
  approved: 'admin-badge--green',
  passed: 'admin-badge--green',
  draft: 'admin-badge--orange',
  processing: 'admin-badge--blue',
  pending: 'admin-badge--blue',
  archived: 'admin-badge--muted',
  suspended: 'admin-badge--red',
  revoked: 'admin-badge--red',
  failed: 'admin-badge--red',
}

export const StatusBadge = ({ status, label }) => {
  const key = String(status || '').toLowerCase()
  return (
    <span className={`admin-badge ${STATUS_STYLES[key] || 'admin-badge--muted'}`}>
      <span className="admin-badge__dot" aria-hidden="true" />
      {label || status || '—'}
    </span>
  )
}

/* ------------------------------------------------------------------ */

/** Chips + text box. Enter or comma adds; Backspace on empty removes the last chip. */
export const TagInput = ({ label, value = [], onChange, placeholder = 'Type and press Enter', max = 100, hint }) => {
  const [draft, setDraft] = useState('')
  const inputId = useId()

  const add = (raw) => {
    const items = raw.split(',').map((item) => item.trim()).filter(Boolean)
    if (!items.length) return
    const next = [...value]
    items.forEach((item) => {
      if (next.length < max && !next.some((existing) => existing.toLowerCase() === item.toLowerCase())) next.push(item)
    })
    onChange(next)
    setDraft('')
  }

  return (
    <div className="text-sm font-semibold">
      <label htmlFor={inputId}>{label}</label>
      <div className="admin-tag-input mt-1">
        <AnimatePresence initial={false}>
          {value.map((tag) => (
            <motion.span
              key={tag}
              layout
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.8 }}
              className="admin-tag"
            >
              {tag}
              <button type="button" aria-label={`Remove ${tag}`} onClick={() => onChange(value.filter((item) => item !== tag))}>
                <X size={12} />
              </button>
            </motion.span>
          ))}
        </AnimatePresence>
        <input
          id={inputId}
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter' || event.key === ',') {
              event.preventDefault()
              add(draft)
            } else if (event.key === 'Backspace' && !draft && value.length) {
              onChange(value.slice(0, -1))
            }
          }}
          onBlur={() => add(draft)}
          placeholder={value.length ? '' : placeholder}
          className="min-w-[8rem] flex-1 bg-transparent py-1 text-sm font-medium outline-none placeholder:text-[var(--text-muted)]"
        />
      </div>
      {hint ? <p className="mt-1 text-xs font-normal text-[var(--text-muted)]">{hint}</p> : null}
    </div>
  )
}

/* ------------------------------------------------------------------ */

const useDialogFocus = (open, containerRef, onClose) => {
  // Ref keeps the effect from re-running (and stealing focus) on every render.
  const onCloseRef = useRef(onClose)
  onCloseRef.current = onClose

  useEffect(() => {
    if (!open) return undefined
    const previous = document.activeElement
    const { overflow } = document.body.style
    document.body.style.overflow = 'hidden'
    const timer = window.setTimeout(() => {
      const first = containerRef.current?.querySelector('input, select, textarea, button:not([data-close])')
      ;(first || containerRef.current)?.focus()
    }, 60)

    const onKeyDown = (event) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        onCloseRef.current?.()
        return
      }
      if (event.key !== 'Tab' || !containerRef.current) return
      const focusable = containerRef.current.querySelectorAll('a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])')
      if (!focusable.length) return
      const first = focusable[0]
      const last = focusable[focusable.length - 1]
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault()
        first.focus()
      }
    }
    document.addEventListener('keydown', onKeyDown)
    return () => {
      window.clearTimeout(timer)
      document.removeEventListener('keydown', onKeyDown)
      document.body.style.overflow = overflow
      previous?.focus?.()
    }
  }, [open, containerRef])
}

/** Slide-over editor panel. */
export const Drawer = ({ open, title, subtitle, onClose, children, footer, width = 'max-w-2xl' }) => {
  const panelRef = useRef(null)
  const reduceMotion = useReducedMotion()
  const titleId = useId()
  useDialogFocus(open, panelRef, onClose)

  return (
    <AnimatePresence>
      {open ? (
        <motion.div className="admin-drawer-backdrop" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onMouseDown={(event) => { if (event.target === event.currentTarget) onClose?.() }}>
          <motion.aside
            ref={panelRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            tabIndex={-1}
            className={`admin-drawer ${width}`}
            initial={reduceMotion ? { opacity: 0 } : { x: '100%' }}
            animate={reduceMotion ? { opacity: 1 } : { x: 0 }}
            exit={reduceMotion ? { opacity: 0 } : { x: '100%' }}
            transition={{ type: 'spring', stiffness: 320, damping: 34 }}
          >
            <header className="admin-drawer__header">
              <div className="min-w-0">
                <h2 id={titleId} className="truncate text-xl font-bold">{title}</h2>
                {subtitle ? <p className="mt-0.5 text-sm text-[var(--text-secondary)]">{subtitle}</p> : null}
              </div>
              <button type="button" data-close onClick={onClose} className="admin-icon-btn" aria-label="Close panel">
                <X size={18} />
              </button>
            </header>
            <div className="admin-drawer__body">{children}</div>
            {footer ? <footer className="admin-drawer__footer">{footer}</footer> : null}
          </motion.aside>
        </motion.div>
      ) : null}
    </AnimatePresence>
  )
}

/**
 * Promise-free confirm dialog. Pass `request` = { title, message, confirmLabel, tone, input }
 * and handle `onConfirm(text)`; `input` adds a required reason field.
 */
export const ConfirmDialog = ({ request, onCancel, onConfirm, busy = false }) => {
  const panelRef = useRef(null)
  const [text, setText] = useState('')
  const reduceMotion = useReducedMotion()
  const titleId = useId()
  useDialogFocus(Boolean(request), panelRef, onCancel)

  useEffect(() => { setText('') }, [request])

  return (
    <AnimatePresence>
      {request ? (
        <motion.div className="admin-drawer-backdrop admin-drawer-backdrop--center" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
          <motion.form
            ref={panelRef}
            role="alertdialog"
            aria-modal="true"
            aria-labelledby={titleId}
            className="admin-confirm"
            initial={reduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.94, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={reduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.96 }}
            transition={{ type: 'spring', stiffness: 380, damping: 30 }}
            onSubmit={(event) => {
              event.preventDefault()
              if (request.input && !text.trim()) return
              onConfirm(text.trim())
            }}
          >
            <span className={`flex h-12 w-12 items-center justify-center rounded-2xl ${request.tone === 'danger' ? 'admin-tint-red' : TONES.orange}`}>
              <AlertTriangle size={22} />
            </span>
            <h2 id={titleId} className="mt-4 text-xl font-bold">{request.title}</h2>
            {request.message ? <p className="mt-2 text-sm leading-6 text-[var(--text-secondary)]">{request.message}</p> : null}
            {request.input ? (
              <label className="mt-4 block text-sm font-semibold">
                {request.input}
                <textarea required rows={3} value={text} onChange={(event) => setText(event.target.value)} className="input-field mt-1 w-full" />
              </label>
            ) : null}
            <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <button type="button" className="btn-secondary" onClick={onCancel} disabled={busy}>Cancel</button>
              <button type="submit" className={request.tone === 'danger' ? 'btn-primary admin-btn-danger' : 'btn-primary'} disabled={busy || (request.input && !text.trim())}>
                {busy ? 'Working…' : request.confirmLabel || 'Confirm'}
              </button>
            </div>
          </motion.form>
        </motion.div>
      ) : null}
    </AnimatePresence>
  )
}

/* ------------------------------------------------------------------ */

export const SkeletonRows = ({ rows = 5, columns = 4 }) => (
  <div className="space-y-3" role="status" aria-label="Loading">
    <span className="sr-only">Loading…</span>
    {Array.from({ length: rows }, (_, row) => (
      <div key={row} className="flex items-center gap-4 rounded-2xl border border-[var(--border-soft)] p-4">
        <Skeleton className="h-10 w-10 shrink-0 rounded-xl" />
        <div className="grid flex-1 gap-2" style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}>
          {Array.from({ length: columns }, (__, column) => (
            <Skeleton key={column} className="h-3.5" style={{ width: `${55 + ((row + column) % 4) * 12}%` }} />
          ))}
        </div>
      </div>
    ))}
  </div>
)

export const SkeletonCards = ({ count = 6 }) => (
  <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3" role="status" aria-label="Loading">
    <span className="sr-only">Loading…</span>
    {Array.from({ length: count }, (_, index) => (
      <div key={index} className="rounded-2xl border border-[var(--border-soft)] p-5">
        <div className="flex justify-between"><Skeleton className="h-6 w-20 rounded-full" /><Skeleton className="h-8 w-8 rounded-full" /></div>
        <Skeleton className="mt-4 h-5 w-3/4" />
        <Skeleton className="mt-2 h-3.5 w-full" />
        <Skeleton className="mt-2 h-3.5 w-2/3" />
        <div className="mt-5 flex gap-2"><Skeleton className="h-6 w-16 rounded-full" /><Skeleton className="h-6 w-20 rounded-full" /></div>
      </div>
    ))}
  </div>
)

/* ------------------------------------------------------------------ */

export const Pager = ({ page, pages, total, onChange, disabled }) => (
  pages > 1 || total ? (
    <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-soft)] pt-4">
      <p className="text-sm text-[var(--text-secondary)]">
        {total ? <><strong>{total}</strong> records · </> : null}Page {page} of {pages}
      </p>
      <div className="flex gap-2">
        <button type="button" className="btn-secondary !px-4 !py-2" disabled={disabled || page <= 1} onClick={() => onChange(page - 1)}>Previous</button>
        <button type="button" className="btn-secondary !px-4 !py-2" disabled={disabled || page >= pages} onClick={() => onChange(page + 1)}>Next</button>
      </div>
    </div>
  ) : null
)

/* ------------------------------------------------------------------ */

/**
 * Decorative hero graphic: a constellation of connected platform nodes
 * (users → content → insights) with travelling signal pulses. Pure SVG/CSS.
 */
export const AdminHeroGraphic = () => (
  <svg className="admin-hero-graphic" viewBox="0 0 320 220" aria-hidden="true" focusable="false">
    <defs>
      <linearGradient id="admin-link" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" style={{ stopColor: 'var(--brand-blue)' }} />
        <stop offset="100%" style={{ stopColor: 'var(--brand-orange)' }} />
      </linearGradient>
      <radialGradient id="admin-core" cx="50%" cy="50%" r="50%">
        <stop offset="0%" style={{ stopColor: 'var(--brand-orange)', stopOpacity: 0.55 }} />
        <stop offset="100%" style={{ stopColor: 'var(--brand-orange)', stopOpacity: 0 }} />
      </radialGradient>
    </defs>

    {/* orbit rings */}
    <circle cx="160" cy="110" r="78" className="admin-hero-orbit" />
    <circle cx="160" cy="110" r="52" className="admin-hero-orbit admin-hero-orbit--inner" />

    {/* links */}
    {[
      'M160 110 L58 54', 'M160 110 L270 48', 'M160 110 L272 168', 'M160 110 L52 170', 'M160 110 L160 22',
      'M58 54 L160 22', 'M270 48 L160 22', 'M52 170 L272 168',
    ].map((d, index) => (
      <g key={d}>
        <path d={d} className="admin-hero-link" />
        <path d={d} pathLength="1" className="admin-hero-pulse" style={{ animationDelay: `${index * 0.45}s` }} />
      </g>
    ))}

    {/* core */}
    <circle cx="160" cy="110" r="40" fill="url(#admin-core)" className="admin-hero-core-glow" />
    <circle cx="160" cy="110" r="20" style={{ fill: 'var(--brand-orange)' }} />
    <path d="M152 110l5 5 11-11" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />

    {/* satellite nodes */}
    {[
      { x: 58, y: 54, c: 'var(--brand-blue)' },
      { x: 270, y: 48, c: 'var(--brand-green)' },
      { x: 272, y: 168, c: 'var(--brand-lilac)' },
      { x: 52, y: 170, c: 'var(--brand-sky)' },
      { x: 160, y: 22, c: 'var(--brand-blue)' },
    ].map((node, index) => (
      <g key={`${node.x}-${node.y}`} className="admin-hero-node" style={{ animationDelay: `${index * 0.6}s` }}>
        <circle cx={node.x} cy={node.y} r="13" style={{ fill: node.c, opacity: 0.22 }} />
        <circle cx={node.x} cy={node.y} r="7" style={{ fill: node.c }} />
      </g>
    ))}
  </svg>
)
