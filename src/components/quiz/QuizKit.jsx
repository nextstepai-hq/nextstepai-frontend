import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion, useAnimationControls, useReducedMotion } from 'framer-motion'
import { Check, CheckCircle2, XCircle } from 'lucide-react'
import AnimatedNumber from '../AnimatedNumber'

/*
 * Shared quiz building blocks.
 *
 * Honesty rule: answers are graded on the server, so selecting an option
 * only celebrates the *choice* (pop, ripple, burst, check). Nothing here
 * hints whether the choice is correct until real results come back.
 */

const BRAND = ['var(--brand-blue)', 'var(--brand-orange)', 'var(--brand-green)', 'var(--brand-lilac)']
const EASE = [0.22, 1, 0.36, 1]

export const optionLetter = (index) => String.fromCharCode(65 + index)

/* ------------------------------------------------------------------ */
/* Particle burst around the option badge                              */
/* ------------------------------------------------------------------ */

const PARTICLES = Array.from({ length: 10 }, (_, i) => {
  const angle = (i / 10) * Math.PI * 2 + (i % 2 ? 0.25 : 0)
  const distance = 20 + (i % 3) * 6
  return {
    x: Math.cos(angle) * distance,
    y: Math.sin(angle) * distance,
    color: BRAND[i % BRAND.length],
    shape: i % 3 === 0 ? 'bar' : 'dot',
    rotate: (angle * 180) / Math.PI,
  }
})

const Burst = () => (
  <span className="quiz-burst" aria-hidden="true">
    {PARTICLES.map((particle, i) => (
      <motion.span
        key={i}
        className={`quiz-burst__piece quiz-burst__piece--${particle.shape}`}
        style={{ background: particle.color, rotate: particle.rotate }}
        initial={{ x: 0, y: 0, opacity: 1, scale: 0.4 }}
        animate={{ x: particle.x, y: particle.y, opacity: 0, scale: 1 }}
        transition={{ duration: 0.62, ease: EASE }}
      />
    ))}
  </span>
)

/* ------------------------------------------------------------------ */
/* Option button                                                       */
/* ------------------------------------------------------------------ */

export const QuizOption = ({ index, selected, onSelect, disabled = false, children }) => {
  const reduceMotion = useReducedMotion()
  const controls = useAnimationControls()
  const buttonRef = useRef(null)
  const pointRef = useRef(null)
  const wasSelected = useRef(selected)
  const [pulse, setPulse] = useState(null)

  // Celebrate each new selection (mouse, touch or keyboard shortcut).
  useEffect(() => {
    if (selected && !wasSelected.current) {
      const rect = buttonRef.current?.getBoundingClientRect()
      const point = pointRef.current || (rect ? { x: rect.width / 2, y: rect.height / 2 } : { x: 0, y: 0 })
      pointRef.current = null
      setPulse({ id: Date.now(), ...point })
      if (!reduceMotion) controls.start({ scale: [1, 1.025, 1], transition: { duration: 0.32, ease: EASE } })
    }
    wasSelected.current = selected
  }, [selected, reduceMotion, controls])

  const handlePointerDown = (event) => {
    const rect = buttonRef.current?.getBoundingClientRect()
    if (rect) pointRef.current = { x: event.clientX - rect.left, y: event.clientY - rect.top }
  }

  const letter = optionLetter(index)

  return (
    <motion.button
      ref={buttonRef}
      type="button"
      animate={controls}
      whileTap={reduceMotion || disabled ? undefined : { scale: 0.985 }}
      onPointerDown={handlePointerDown}
      onClick={onSelect}
      disabled={disabled}
      aria-pressed={selected}
      className={`quiz-option ${selected ? 'is-selected' : ''}`}
    >
      <span className="quiz-option__ripples" aria-hidden="true">
        {pulse && !reduceMotion ? (
          <span key={pulse.id} className="quiz-option__ripple" style={{ left: pulse.x, top: pulse.y }} />
        ) : null}
      </span>

      <span className="quiz-option__badge" aria-hidden="true">
        <AnimatePresence mode="wait" initial={false}>
          {selected ? (
            <motion.span
              key="check"
              initial={reduceMotion ? false : { scale: 0, rotate: -60 }}
              animate={{ scale: 1, rotate: 0 }}
              exit={reduceMotion ? undefined : { scale: 0 }}
              transition={{ type: 'spring', stiffness: 520, damping: 22 }}
              className="flex"
            >
              <Check size={18} strokeWidth={3} />
            </motion.span>
          ) : (
            <motion.span
              key="letter"
              initial={reduceMotion ? false : { scale: 0.4, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={reduceMotion ? undefined : { scale: 0.4, opacity: 0 }}
              transition={{ duration: 0.16 }}
            >
              {letter}
            </motion.span>
          )}
        </AnimatePresence>
        {pulse && !reduceMotion ? <Burst key={pulse.id} /> : null}
      </span>

      <span className="quiz-option__label">
        <span className="sr-only">Option {letter}: </span>
        {children}
      </span>

      <kbd className="quiz-option__key" aria-hidden="true">{letter}</kbd>
    </motion.button>
  )
}

/* ------------------------------------------------------------------ */
/* Segmented progress                                                  */
/* ------------------------------------------------------------------ */

export const QuizProgress = ({ total, current, isAnswered }) => (
  <div
    className={`quiz-progress ${total > 16 ? 'is-dense' : ''}`}
    role="progressbar"
    aria-valuemin={1}
    aria-valuemax={total}
    aria-valuenow={current + 1}
    aria-label={`Question ${current + 1} of ${total}`}
  >
    {Array.from({ length: total }, (_, i) => {
      const answered = isAnswered(i)
      return (
        <span key={i} className={`quiz-progress__seg ${i === current ? 'is-current' : ''}`}>
          <motion.span
            className="quiz-progress__fill"
            initial={false}
            animate={{ scaleX: answered ? 1 : i === current ? 0.3 : 0 }}
            transition={{ duration: 0.45, ease: EASE }}
          />
        </span>
      )
    })}
  </div>
)

/* ------------------------------------------------------------------ */
/* Directional question transitions                                    */
/* ------------------------------------------------------------------ */

const stageVariants = {
  enter: (direction) => ({ opacity: 0, x: direction >= 0 ? 36 : -36 }),
  center: { opacity: 1, x: 0 },
  exit: (direction) => ({ opacity: 0, x: direction >= 0 ? -36 : 36 }),
}

export const QuestionStage = ({ stageKey, direction = 1, children, className = '' }) => {
  const reduceMotion = useReducedMotion()
  return (
    <AnimatePresence mode="wait" initial={false} custom={direction}>
      <motion.div
        key={stageKey}
        custom={direction}
        variants={reduceMotion ? undefined : stageVariants}
        initial={reduceMotion ? false : 'enter'}
        animate="center"
        exit={reduceMotion ? undefined : 'exit'}
        transition={{ duration: 0.28, ease: EASE }}
        className={className}
      >
        {children}
      </motion.div>
    </AnimatePresence>
  )
}

/* ------------------------------------------------------------------ */
/* Keyboard shortcuts: A-D / 1-9 picks, Enter advances                 */
/* ------------------------------------------------------------------ */

export const useQuizHotkeys = ({ enabled, optionCount, onPick, onNext }) => {
  const handlers = useRef({ onPick, onNext })
  handlers.current = { onPick, onNext }

  useEffect(() => {
    if (!enabled) return undefined
    const handleKeyDown = (event) => {
      if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.altKey || event.repeat) return
      const target = event.target
      if (target && (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName))) return

      const key = event.key.toLowerCase()
      let index = -1
      if (/^[1-9]$/.test(key)) index = Number(key) - 1
      else if (/^[a-z]$/.test(key)) index = key.charCodeAt(0) - 97

      if (index >= 0 && index < optionCount) {
        event.preventDefault()
        handlers.current.onPick?.(index)
        return
      }
      if (key === 'enter' && target?.tagName !== 'BUTTON' && target?.tagName !== 'A' && handlers.current.onNext) {
        event.preventDefault()
        handlers.current.onNext()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [enabled, optionCount])
}

/* ------------------------------------------------------------------ */
/* Results                                                             */
/* ------------------------------------------------------------------ */

export const ScoreRing = ({ percent, passed, passMark, size = 148, label = 'Score' }) => {
  const reduceMotion = useReducedMotion()
  const value = Math.max(0, Math.min(100, Math.round(Number(percent) || 0)))
  const radius = 58
  const circumference = 2 * Math.PI * radius
  const color = passed ? 'var(--brand-green)' : 'var(--brand-orange)'
  const markAngle = passMark ? (passMark / 100) * 360 - 90 : null

  return (
    <div className="quiz-ring" style={{ width: size, height: size }}>
      <svg viewBox="0 0 140 140" className="h-full w-full -rotate-90" aria-hidden="true">
        <circle cx="70" cy="70" r={radius} fill="none" strokeWidth="11" style={{ stroke: 'var(--surface-strong)' }} />
        <motion.circle
          cx="70"
          cy="70"
          r={radius}
          fill="none"
          strokeWidth="11"
          strokeLinecap="round"
          style={{ stroke: color }}
          strokeDasharray={circumference}
          initial={reduceMotion ? false : { strokeDashoffset: circumference }}
          animate={{ strokeDashoffset: circumference * (1 - value / 100) }}
          transition={{ duration: 1.2, ease: EASE, delay: 0.15 }}
        />
      </svg>
      {markAngle !== null ? (
        <span
          className="quiz-ring__mark"
          style={{ transform: `rotate(${markAngle + 90}deg)` }}
          title={`Pass mark ${passMark}%`}
          aria-hidden="true"
        />
      ) : null}
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <AnimatedNumber value={value} suffix="%" duration={1.2} className="quiz-ring__value text-3xl font-extrabold text-[var(--text-primary)]" />
        <span className="text-[0.68rem] font-bold uppercase tracking-[0.18em] text-[var(--text-muted)]">{label}</span>
      </div>
    </div>
  )
}

const CONFETTI = Array.from({ length: 34 }, (_, i) => ({
  left: (i * 37) % 100,
  delay: ((i * 53) % 40) / 100,
  duration: 1.6 + ((i * 29) % 90) / 100,
  drift: ((i * 47) % 120) - 60,
  spin: 240 + ((i * 61) % 480),
  color: BRAND[i % BRAND.length],
  shape: i % 3,
}))

/** Celebratory confetti. Render it only for a real, server-confirmed pass. */
export const Confetti = () => {
  const reduceMotion = useReducedMotion()
  if (reduceMotion) return null
  return (
    <div className="quiz-confetti" aria-hidden="true">
      {CONFETTI.map((piece, i) => (
        <span
          key={i}
          className={`quiz-confetti__piece quiz-confetti__piece--${piece.shape}`}
          style={{
            left: `${piece.left}%`,
            background: piece.color,
            animationDelay: `${piece.delay}s`,
            animationDuration: `${piece.duration}s`,
            '--drift': `${piece.drift}px`,
            '--spin': `${piece.spin}deg`,
          }}
        />
      ))}
    </div>
  )
}

export const ReviewList = ({ results = [] }) => {
  const reduceMotion = useReducedMotion()
  return (
    <ol className="space-y-3 text-left">
      {results.map((result, index) => {
        const correct = Boolean(result.is_correct)
        return (
          <motion.li
            key={`${result.question}-${index}`}
            initial={reduceMotion ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, delay: 0.5 + Math.min(index, 10) * 0.07, ease: EASE }}
            className={`quiz-review ${correct ? 'is-correct' : 'is-wrong'}`}
          >
            <span className="quiz-review__icon" aria-hidden="true">
              {correct ? <CheckCircle2 size={18} /> : <XCircle size={18} />}
            </span>
            <div className="min-w-0 flex-1">
              <p className="font-semibold text-[var(--text-primary)]">
                <span className="sr-only">{correct ? 'Correct. ' : 'Incorrect. '}</span>
                {result.question}
              </p>
              <p className="quiz-review__answer mt-2 text-sm">Your answer: {result.user_answer || '(No answer)'}</p>
              {!correct && result.correct_answer ? (
                <p className="mt-1 text-sm font-semibold" style={{ color: 'var(--brand-green)' }}>Correct answer: {result.correct_answer}</p>
              ) : null}
              {result.explanation ? (
                <p className="mt-2 text-xs leading-6 text-[var(--text-secondary)]">{result.explanation}</p>
              ) : null}
            </div>
          </motion.li>
        )
      })}
    </ol>
  )
}
