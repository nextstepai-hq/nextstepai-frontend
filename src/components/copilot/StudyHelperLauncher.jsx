import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useLocation, useNavigate } from 'react-router-dom'
import { motion, useReducedMotion } from 'framer-motion'
import { GraduationCap, MessageCircle, X } from 'lucide-react'
import useAuthStore from '../../store/authStore'
import CopilotChat from './CopilotChat'

const HIDDEN_ON = [/^\/copilot/, /^\/admin/]
const INTRO_KEY = 'nextstep-study-helper-intro'

/**
 * Floating "study helper" button on every learner page. It opens the Career
 * Copilot in a panel so the learner can ask questions without leaving the
 * lesson. The chat stays mounted after the first open, so a conversation (or
 * a reply that is still streaming) survives closing and reopening the panel.
 */
const StudyHelperLauncher = () => {
  const reduceMotion = useReducedMotion()
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated)

  const [open, setOpen] = useState(false)
  const [mounted, setMounted] = useState(false)
  const [showIntro, setShowIntro] = useState(false)
  const launcherRef = useRef(null)
  const panelRef = useRef(null)

  const hidden = !isAuthenticated || HIDDEN_ON.some((pattern) => pattern.test(pathname))

  // Briefly introduce the button once per browser session.
  useEffect(() => {
    if (hidden || sessionStorage.getItem(INTRO_KEY)) return undefined
    sessionStorage.setItem(INTRO_KEY, '1')
    setShowIntro(true)
    const timer = window.setTimeout(() => setShowIntro(false), 6000)
    return () => window.clearTimeout(timer)
  }, [hidden])

  // Close when the learner navigates to a page where the helper is hidden.
  useEffect(() => {
    if (hidden) setOpen(false)
  }, [hidden])

  // Escape closes the panel (dialogs opened from inside it handle Escape first).
  useEffect(() => {
    if (!open) return undefined
    const handleKeyDown = (event) => {
      if (event.key !== 'Escape' || document.querySelector('.admin-drawer-backdrop')) return
      setOpen(false)
      launcherRef.current?.focus()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [open])

  // Move focus into the panel when it opens.
  useEffect(() => {
    if (!open) return undefined
    const timer = window.setTimeout(() => panelRef.current?.querySelector('textarea')?.focus(), 220)
    return () => window.clearTimeout(timer)
  }, [open])

  if (hidden) return null

  const toggle = () => {
    setMounted(true)
    setShowIntro(false)
    setOpen((current) => !current)
  }

  const close = () => {
    setOpen(false)
    launcherRef.current?.focus()
  }

  const expand = (conversationId) => {
    setOpen(false)
    navigate(conversationId ? `/copilot?c=${conversationId}` : '/copilot')
  }

  // Rendered on <body>: the page content sits in its own stacking layer, so
  // inside it the button and panel would slide under the footer on scroll.
  return createPortal(
    <>
      {mounted ? (
        <motion.div
          ref={panelRef}
          id="study-helper-panel"
          role="dialog"
          aria-label="Career Copilot"
          aria-hidden={!open}
          className={`copilot-panel ${open ? 'is-open' : ''}`}
          initial={false}
          animate={open
            ? { opacity: 1, y: 0, scale: 1 }
            : { opacity: 0, y: reduceMotion ? 0 : 16, scale: reduceMotion ? 1 : 0.96 }}
          transition={{ duration: reduceMotion ? 0 : 0.24, ease: [0.22, 1, 0.36, 1] }}
        >
          <CopilotChat variant="widget" onClose={close} onExpand={expand} />
        </motion.div>
      ) : null}

      <div className={`study-launcher-wrap ${open ? 'is-open' : ''}`}>
        <span className={`study-launcher__label ${showIntro && !open ? 'is-visible' : ''}`} aria-hidden="true">
          <strong>Stuck on something?</strong>
          Ask your study buddy
        </span>
        <motion.button
          ref={launcherRef}
          type="button"
          onClick={toggle}
          aria-expanded={open}
          aria-controls={mounted ? 'study-helper-panel' : undefined}
          aria-label={open ? 'Close Career Copilot' : 'Ask the Career Copilot, your study helper'}
          title={open ? 'Close' : 'Ask your study buddy'}
          className="study-launcher"
          initial={reduceMotion ? false : { scale: 0, rotate: -20 }}
          animate={{ scale: 1, rotate: 0 }}
          transition={{ type: 'spring', stiffness: 260, damping: 18, delay: 0.4 }}
          whileHover={reduceMotion ? undefined : { y: -3 }}
          whileTap={reduceMotion ? undefined : { scale: 0.94 }}
        >
          <span className="study-launcher__orbit" aria-hidden="true"><i /><i /><i /></span>
          <motion.span
            key={open ? 'close' : 'cap'}
            className="study-launcher__icon"
            initial={reduceMotion ? false : { rotate: open ? -90 : 30, scale: 0.6, opacity: 0 }}
            animate={{ rotate: 0, scale: 1, opacity: 1 }}
            transition={{ duration: 0.25 }}
            aria-hidden="true"
          >
            {open ? <X size={26} strokeWidth={2.4} /> : <GraduationCap size={30} strokeWidth={2} />}
          </motion.span>
          {!open ? (
            <span className="study-launcher__badge" aria-hidden="true">
              <MessageCircle size={13} strokeWidth={2.6} />
            </span>
          ) : null}
        </motion.button>
      </div>
    </>,
    document.body,
  )
}

export default StudyHelperLauncher
