import { useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import {
  AlertTriangle,
  Check,
  Compass,
  Flag,
  Milestone,
  Pencil,
  RefreshCw,
  Route,
  ScanSearch,
  Sparkles,
} from 'lucide-react'
import ElapsedTime from './ElapsedTime'

/* ------------------------------------------------------------------ */
/* Animated career path                                                */
/* ------------------------------------------------------------------ */

// Smooth S-curve through fixed joints, so milestone positions are exact.
const VIEW_W = 600
const VIEW_H = 220
const START = { x: 40, y: 178 }
const JOINTS = [
  { x: 200, y: 128 },
  { x: 330, y: 132 },
  { x: 460, y: 84 },
]
const END = { x: 560, y: 46 }
const PATH_D = `M${START.x} ${START.y} C 110 178, 140 124, ${JOINTS[0].x} ${JOINTS[0].y} S 290 150, ${JOINTS[1].x} ${JOINTS[1].y} S 420 76, ${JOINTS[2].x} ${JOINTS[2].y} S 535 60, ${END.x} ${END.y}`
// Rough share of the path length at each node, used to sync pulses with the comet.
const NODE_POS = [0.3, 0.55, 0.8]

const pct = (value, total) => `${(value / total) * 100}%`

/**
 * status: 'generating' | 'success' | 'error'
 * Milestone labels use the user's real skill gaps when available.
 */
export const AnimatedCareerPath = ({ status, targetRole, milestones = [], currentSkillsCount = 0 }) => {
  const labels = JOINTS.map((_, index) => milestones[index])

  return (
    <div className={`ns-path-stage ns-path--${status}`}>
      <svg viewBox={`0 0 ${VIEW_W} ${VIEW_H}`} aria-hidden="true" focusable="false">
        <defs>
          <linearGradient id="ns-path-gradient" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" style={{ stopColor: 'var(--brand-blue)' }} />
            <stop offset="65%" style={{ stopColor: 'var(--brand-sky)' }} />
            <stop offset="100%" style={{ stopColor: status === 'success' ? 'var(--brand-green)' : 'var(--brand-orange)' }} />
          </linearGradient>
        </defs>

        <path d={PATH_D} className="ns-path-base" />
        {status === 'generating' ? <path d={PATH_D} pathLength="1" className="ns-path-comet" /> : null}
        <path d={PATH_D} pathLength="1" className="ns-path-progress" />

        {/* Start */}
        <circle cx={START.x} cy={START.y} r="9" style={{ fill: 'var(--brand-blue)' }} />
        <circle cx={START.x} cy={START.y} r="4" style={{ fill: 'var(--surface-elevated)' }} />

        {/* Milestones */}
        {JOINTS.map((joint, index) => (
          <g key={index} style={{ '--ns-pos': NODE_POS[index] }}>
            <circle cx={joint.x} cy={joint.y} r="9" className="ns-node-ring" />
            <circle cx={joint.x} cy={joint.y} r="8" className="ns-node-dot" />
          </g>
        ))}

        {/* Destination */}
        <circle cx={END.x} cy={END.y} r="26" className="ns-destination-glow" />
        <circle cx={END.x} cy={END.y} r="14" className="ns-destination-core" />
        <g transform={`translate(${END.x - 7} ${END.y - 8})`} stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" fill="none">
          {status === 'success'
            ? <path d="M2 8.5l3.5 3.5L12.5 4" />
            : <path d="M3 15V2l9 3.5L3 9" />}
        </g>
      </svg>

      {/* HTML labels stay readable at any width */}
      <span className="ns-path-label ns-path-label--start" style={{ left: 0, top: pct(START.y + 14, VIEW_H) }}>
        You today
        {currentSkillsCount > 0 ? (
          <span className="block font-semibold text-[var(--text-muted)]">{currentSkillsCount} skills found</span>
        ) : null}
      </span>

      {labels.map((label, index) => (label ? (
        <span
          key={index}
          className="ns-path-label ns-path-label--milestone"
          style={{
            left: pct(JOINTS[index].x, VIEW_W),
            top: pct(JOINTS[index].y + (index === 1 ? 16 : -40), VIEW_H),
          }}
        >
          <span className="line-clamp-2">{label}</span>
        </span>
      ) : null))}

      <span
        className="ns-path-label ns-path-label--destination"
        style={{ right: 0, top: pct(END.y + 30, VIEW_H) }}
      >
        <span className="line-clamp-2">{targetRole || 'Your goal'}</span>
      </span>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Stages                                                              */
/* ------------------------------------------------------------------ */

const STAGES = [
  { id: 'destination', title: 'Understanding your destination', detail: 'Reading your career goal alongside your current profile.', icon: Compass },
  { id: 'gaps', title: 'Identifying skill gaps', detail: 'Working out which skills are missing or need strengthening.', icon: ScanSearch },
  { id: 'journey', title: 'Building your learning journey', detail: 'Ordering skills, learning activities and practice tasks.', icon: Route },
  { id: 'milestones', title: 'Setting your milestones', detail: 'Shaping clear, achievable steps toward your goal.', icon: Milestone },
]

const stageStatus = (status) => (status === 'success' ? 'done' : status === 'error' ? 'error' : 'active')

export const RoadmapGenerationStages = ({ status, reduceMotion }) => {
  const rowStatus = stageStatus(status)
  return (
    <ol className="grid gap-2 sm:grid-cols-2">
      {STAGES.map((stage, index) => {
        const Icon = stage.icon
        return (
          <li key={stage.id} className={`ns-stage ns-stage--${rowStatus}`}>
            <span className="ns-stage__icon" aria-hidden="true">
              {rowStatus === 'done' ? (
                <motion.span
                  initial={reduceMotion ? false : { scale: 0.3 }}
                  animate={{ scale: 1 }}
                  transition={{ type: 'spring', stiffness: 320, damping: 18, delay: reduceMotion ? 0 : index * 0.12 }}
                >
                  <Check size={16} strokeWidth={3} />
                </motion.span>
              ) : <Icon size={15} />}
            </span>
            <div className="min-w-0 pt-0.5">
              <p className="text-sm font-bold text-[var(--text-primary)]">
                {stage.title}
                <span className="sr-only">
                  {rowStatus === 'done' ? ' — complete' : rowStatus === 'error' ? ' — stopped' : ' — in progress'}
                </span>
              </p>
              <p className="mt-0.5 text-xs leading-5 text-[var(--text-secondary)]">{stage.detail}</p>
            </div>
          </li>
        )
      })}
    </ol>
  )
}

/* ------------------------------------------------------------------ */
/* Motivational messages                                               */
/* ------------------------------------------------------------------ */

const buildMessages = (targetRole) => {
  const role = targetRole?.trim()
  return [
    "You don't need to know everything. You just need to know your next step.",
    'A clear direction makes learning more meaningful.',
    role
      ? `Every skill you build brings you closer to your ${role} goal.`
      : 'Every skill you build brings you closer to your goal.',
    'Your career journey deserves a personalized plan.',
    'Small steps today can create big opportunities tomorrow.',
    'Stop guessing what to learn. Start following a clear direction.',
    role
      ? `Your ${role} roadmap is being shaped around your goals and skills.`
      : 'Your roadmap is being shaped around your goals and skills.',
  ]
}

const MESSAGE_INTERVAL_MS = 5200

export const MotivationalMessage = ({ targetRole, paused = false }) => {
  const reduceMotion = useReducedMotion()
  const messages = useMemo(() => buildMessages(targetRole), [targetRole])
  const [index, setIndex] = useState(0)

  useEffect(() => {
    if (paused) return undefined
    const id = window.setInterval(() => setIndex((current) => (current + 1) % messages.length), MESSAGE_INTERVAL_MS)
    return () => window.clearInterval(id)
  }, [paused, messages.length])

  return (
    <div className="relative flex min-h-[3.5rem] items-center justify-center text-center">
      <AnimatePresence mode="wait" initial={false}>
        <motion.p
          key={index}
          initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -12 }}
          transition={{ duration: 0.45, ease: 'easeOut' }}
          className="max-w-xl text-base font-semibold italic leading-7 text-[var(--text-primary)] sm:text-lg"
        >
          “{messages[index]}”
        </motion.p>
      </AnimatePresence>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Full experience (modal overlay)                                     */
/* ------------------------------------------------------------------ */

const SUCCESS_HOLD_MS = 1700
const SUCCESS_HOLD_REDUCED_MS = 700

/**
 * Shown while POST /roadmaps/generate is in flight. The endpoint is a single
 * request with no progress events, so all four stages show as in-progress
 * together and complete together only when the response succeeds.
 *
 * status: 'generating' | 'success' | 'error'
 */
const RoadmapGenerationExperience = ({
  status,
  targetRole,
  skillGaps = [],
  currentSkillsCount = 0,
  startedAt,
  error,
  onRetry,
  onClose,
  onComplete,
}) => {
  const reduceMotion = useReducedMotion()
  const panelRef = useRef(null)
  const headingRef = useRef(null)
  const previouslyFocused = useRef(null)
  const onCompleteRef = useRef(onComplete)
  onCompleteRef.current = onComplete

  // Focus management: move focus in, restore on unmount, lock page scroll.
  useEffect(() => {
    previouslyFocused.current = document.activeElement
    headingRef.current?.focus()
    const { overflow } = document.body.style
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = overflow
      previouslyFocused.current?.focus?.()
    }
  }, [])

  // Hand over to the real roadmap page once the success beat has played.
  useEffect(() => {
    if (status !== 'success') return undefined
    const id = window.setTimeout(() => onCompleteRef.current?.(), reduceMotion ? SUCCESS_HOLD_REDUCED_MS : SUCCESS_HOLD_MS)
    return () => window.clearTimeout(id)
  }, [status, reduceMotion])

  useEffect(() => {
    if (status === 'error') headingRef.current?.focus()
  }, [status])

  // Keep Tab inside the dialog; Escape closes only when there is nothing in flight.
  const handleKeyDown = (event) => {
    if (event.key === 'Escape' && status === 'error') {
      event.preventDefault()
      onClose?.()
      return
    }
    if (event.key !== 'Tab' || !panelRef.current) return
    const focusable = panelRef.current.querySelectorAll('button:not([disabled]), [tabindex]:not([tabindex="-1"])')
    if (!focusable.length) {
      event.preventDefault()
      return
    }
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

  const heading = {
    generating: 'Your future starts with a plan',
    success: 'Your personalized roadmap is ready',
    error: "We couldn't build your roadmap",
  }[status]

  const milestones = (Array.isArray(skillGaps) ? skillGaps : []).filter((gap) => typeof gap === 'string' && gap.trim()).slice(0, 3)

  return (
    <motion.div
      className="ns-overlay"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.25 }}
      onKeyDown={handleKeyDown}
    >
      <motion.div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="roadmap-generation-heading"
        aria-describedby="roadmap-generation-status"
        className="ns-overlay__panel"
        initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 24, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 12, scale: 0.98 }}
        transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
      >
        <div className="relative">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="eyebrow">
              <Sparkles size={14} /> Roadmap generation
            </span>
            {status === 'generating' ? (
              <span className="text-xs font-semibold text-[var(--text-muted)]">
                Elapsed <ElapsedTime startedAt={startedAt} className="font-bold text-[var(--text-secondary)]" />
              </span>
            ) : null}
          </div>

          <h2
            id="roadmap-generation-heading"
            ref={headingRef}
            tabIndex={-1}
            className="mt-4 text-2xl font-extrabold outline-none sm:text-3xl"
          >
            <AnimatePresence mode="wait" initial={false}>
              <motion.span
                key={status}
                className="block"
                initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.3 }}
              >
                {heading}
              </motion.span>
            </AnimatePresence>
          </h2>
          <p id="roadmap-generation-status" className="mt-1 text-sm text-[var(--text-secondary)]" aria-live="polite">
            {status === 'generating'
              ? `Mapping the path from your current skills to ${targetRole ? `“${targetRole}”` : 'your goal'}.`
              : status === 'success'
                ? 'Opening your roadmap…'
                : 'Your analysis and selections are saved on this page, so nothing is lost.'}
          </p>

          <AnimatedCareerPath
            status={status}
            targetRole={targetRole}
            milestones={milestones}
            currentSkillsCount={currentSkillsCount}
          />

          {status === 'generating' ? (
            <div className="mt-2">
              <MotivationalMessage targetRole={targetRole} />
            </div>
          ) : null}

          <div className="mt-5">
            <RoadmapGenerationStages status={status} reduceMotion={reduceMotion} />
            {status === 'generating' ? (
              <p className="mt-3 text-center text-xs leading-5 text-[var(--text-muted)]">
                Your roadmap is created in a single AI pass, so these steps complete together.
              </p>
            ) : null}
          </div>

          {status === 'error' ? (
            <motion.div
              initial={reduceMotion ? false : { opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="mt-5 rounded-2xl border border-red-500/30 bg-red-500/5 p-4"
              role="alert"
            >
              <p className="flex items-start gap-2 text-sm font-semibold text-[var(--text-primary)]">
                <AlertTriangle size={18} className="mt-0.5 shrink-0 text-red-500" />
                {error || 'Failed to generate roadmap'}
              </p>
              <div className="mt-4 flex flex-col gap-3 sm:flex-row">
                <button type="button" onClick={onRetry} className="btn-primary flex-1 justify-center py-3">
                  <RefreshCw size={17} /> Try again
                </button>
                <button type="button" onClick={onClose} className="btn-secondary flex-1 justify-center py-3">
                  <Pencil size={16} /> Back to my analysis
                </button>
              </div>
            </motion.div>
          ) : null}

          {status === 'success' ? (
            <motion.p
              initial={reduceMotion ? false : { opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: reduceMotion ? 0 : 0.6, type: 'spring', stiffness: 220, damping: 18 }}
              className="mt-5 flex items-center justify-center gap-2 text-sm font-bold text-[var(--brand-green)]"
            >
              <Flag size={16} /> Destination set — let&apos;s get started.
            </motion.p>
          ) : null}
        </div>
      </motion.div>
    </motion.div>
  )
}

export default RoadmapGenerationExperience
