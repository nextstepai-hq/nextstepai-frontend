import { useCallback, useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { ArrowLeft, ArrowRight, Check, X } from 'lucide-react'
import { useLocation, useNavigate } from 'react-router-dom'
import useAuthStore from '../store/authStore'

const steps = [
  {
    selector: '[data-tour="dashboard-welcome"]',
    path: '/dashboard',
    title: 'Your learning hub',
    description: 'This dashboard brings your learning activity, next steps, and personalized shortcuts together.',
  },
  {
    selector: '[data-tour="main-navigation"]',
    path: '/dashboard',
    title: 'Find the rest of the system here',
    description: 'Use the navigation to open Courses, Roadmaps, Progress, Resume, Leaderboard, and Certificates whenever you need them.',
  },
  {
    selector: '[data-tour="dashboard-primary-action"]',
    path: '/dashboard',
    title: 'Your recommended next action',
    description: 'This button changes to help you continue your current roadmap, or start a skill analysis if you are new.',
  },
  {
    selector: '[data-tour="dashboard-analyze"]',
    path: '/dashboard',
    title: 'Analyze your skills',
    description: 'Start here to compare your resume with the skills needed for your target role.',
  },
  {
    selector: '[data-tour="dashboard-roadmaps"]',
    path: '/dashboard',
    title: 'Open your learning roadmaps',
    description: 'View the personalized learning paths created from your skill analysis.',
  },
  {
    selector: '[data-tour="dashboard-resume"]',
    path: '/dashboard',
    title: 'Build a stronger resume',
    description: 'Use the resume builder to create or improve your professional resume.',
  },
  {
    selector: '[data-tour="dashboard-certificates"]',
    path: '/dashboard',
    title: 'Find your certificates',
    description: 'View certificates earned for completed learning milestones.',
  },
  {
    selector: '[data-tour="analyze-resume"]',
    path: '/analyze',
    title: 'Step 1: Add your resume',
    description: 'Upload a PDF resume so NextStep AI can identify skills and experience. You can click this area to choose a file.',
  },
  {
    selector: '[data-tour="analyze-role"]',
    path: '/analyze',
    title: 'Step 2: Choose your target role',
    description: 'Enter the job title you are working toward. The analysis compares your resume with skills relevant to this role.',
  },
  {
    selector: '[data-tour="analyze-language"]',
    path: '/analyze',
    title: 'Step 3: Pick a learning language',
    description: 'Choose the language you prefer for learning materials and preparation.',
  },
  {
    selector: '[data-tour="analyze-description"]',
    path: '/analyze',
    title: 'Add a job description (optional)',
    description: 'Paste the role description to help tailor the analysis. You can leave this blank if you do not have one.',
  },
  {
    selector: '[data-tour="analyze-submit"], [data-tour="analysis-result-summary"]',
    path: '/analyze',
    title: 'Step 4: Analyze your skills',
    description: 'Select the analysis button when your resume and role are ready. Your strengths and skill gaps will appear below, and you can use them to build a roadmap.',
  },
]

const getVisibleTarget = (selector) => {
  return Array.from(document.querySelectorAll(selector)).find((element) => {
    const rect = element.getBoundingClientRect()
    const style = window.getComputedStyle(element)
    return rect.width > 0 && rect.height > 0 && style.visibility !== 'hidden' && style.display !== 'none'
  })
}

const GettingStartedTour = () => {
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const user = useAuthStore((state) => state.user)
  const [active, setActive] = useState(false)
  const [activeStep, setActiveStep] = useState(0)
  const [targetRect, setTargetRect] = useState(null)
  const [viewport, setViewport] = useState({ width: window.innerWidth, height: window.innerHeight })

  const tourStorageKey = `nextstep-getting-started:${user?.id || user?._id || user?.email || 'learner'}`
  const step = steps[activeStep]

  const closeTour = useCallback(() => {
    if (user) localStorage.setItem(tourStorageKey, 'complete')
    setActive(false)
    setTargetRect(null)
  }, [tourStorageKey, user])

  useEffect(() => {
    const startTour = () => {
      setActiveStep(0)
      setActive(true)
    }
    const startForNewLearner = () => {
      if (user && !localStorage.getItem(tourStorageKey)) startTour()
    }

    window.addEventListener('nextstep:start-tour', startTour)
    window.addEventListener('nextstep:dashboard-ready', startForNewLearner)
    return () => {
      window.removeEventListener('nextstep:start-tour', startTour)
      window.removeEventListener('nextstep:dashboard-ready', startForNewLearner)
    }
  }, [tourStorageKey, user])

  useEffect(() => {
    if (!active) return undefined

    let timeoutId
    let attempts = 0
    let disposed = false

    const locateTarget = () => {
      if (disposed) return
      const target = getVisibleTarget(step.selector)
      if (target) {
        target.scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'nearest' })
        const rect = target.getBoundingClientRect()
        setTargetRect({ top: rect.top, left: rect.left, width: rect.width, height: rect.height })
      } else if (attempts < 180) {
        attempts += 1
        timeoutId = window.setTimeout(locateTarget, 100)
      } else {
        setTargetRect(null)
      }
    }

    locateTarget()

    const updateTarget = () => {
      const target = getVisibleTarget(step.selector)
      if (!target) return
      const rect = target.getBoundingClientRect()
      setTargetRect({ top: rect.top, left: rect.left, width: rect.width, height: rect.height })
    }
    const updateViewport = () => setViewport({ width: window.innerWidth, height: window.innerHeight })

    window.addEventListener('resize', updateViewport)
    window.addEventListener('scroll', updateTarget, true)
    return () => {
      disposed = true
      window.clearTimeout(timeoutId)
      window.removeEventListener('resize', updateViewport)
      window.removeEventListener('scroll', updateTarget, true)
    }
  }, [active, activeStep, pathname, step.selector])

  useEffect(() => {
    if (active && pathname !== step.path) navigate(step.path)
  }, [active, navigate, pathname, step.path])

  useEffect(() => {
    if (!active) return undefined
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') closeTour()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [active, closeTour])

  const goToStep = (nextIndex) => {
    if (nextIndex < 0) return
    if (nextIndex >= steps.length) {
      closeTour()
      return
    }
    setTargetRect(null)
    setActiveStep(nextIndex)
    if (pathname !== steps[nextIndex].path) navigate(steps[nextIndex].path)
  }

  const tooltipWidth = Math.min(360, viewport.width - 32)
  const isShowingAnalysis = activeStep === steps.length - 1 && Boolean(getVisibleTarget('[data-tour="analysis-result-summary"]'))
  const tooltipLeft = targetRect
    ? Math.max(16, Math.min(targetRect.left + targetRect.width / 2 - tooltipWidth / 2, viewport.width - tooltipWidth - 16))
    : Math.max(16, (viewport.width - tooltipWidth) / 2)
  const tooltipTop = targetRect
    ? targetRect.top + targetRect.height + 16 + 220 < viewport.height
      ? targetRect.top + targetRect.height + 16
      : Math.max(16, targetRect.top - 236)
    : Math.max(16, (viewport.height - 230) / 2)

  return (
    <AnimatePresence>
      {active ? (
        <motion.div
          className="pointer-events-none fixed inset-0 z-[100]"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          aria-live="polite"
        >
          <svg
            className="pointer-events-none fixed inset-0 h-full w-full"
            width={viewport.width}
            height={viewport.height}
            aria-hidden="true"
          >
            <defs>
              <mask id="guided-tour-spotlight" maskUnits="userSpaceOnUse" maskContentUnits="userSpaceOnUse">
                <rect width="100%" height="100%" fill="white" />
                {targetRect ? (
                  <rect
                    x={Math.max(4, targetRect.left - 8)}
                    y={Math.max(4, targetRect.top - 8)}
                    width={targetRect.width + 16}
                    height={targetRect.height + 16}
                    rx="18"
                    fill="black"
                  />
                ) : null}
              </mask>
            </defs>
            <rect width="100%" height="100%" fill="rgba(9, 15, 25, 0.78)" mask="url(#guided-tour-spotlight)" />
          </svg>

          {targetRect ? (
            <motion.div
              className="pointer-events-none fixed rounded-[1.25rem] border-2 border-[var(--brand-orange)]"
              animate={{
                top: targetRect.top - 8,
                left: targetRect.left - 8,
                width: targetRect.width + 16,
                height: targetRect.height + 16,
              }}
              transition={{ type: 'spring', stiffness: 220, damping: 28 }}
              style={{ boxShadow: '0 0 0 4px rgba(255, 122, 47, 0.25)' }}
            />
          ) : null}

          <motion.section
            role="dialog"
            aria-modal="true"
            aria-labelledby="guided-tour-title"
            className="pointer-events-auto fixed z-[101] rounded-2xl border border-[var(--border-soft)] bg-[var(--surface-elevated)] p-5 shadow-2xl sm:p-6"
            style={{ top: tooltipTop, left: tooltipLeft, width: tooltipWidth }}
            initial={{ opacity: 0, y: 10, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.2 }}
          >
            <div className="mb-3 flex items-start justify-between gap-3">
              <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-[0.16em] text-[var(--brand-orange)]">
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[var(--brand-orange)]/15">
                  {activeStep + 1}
                </span>
                Guided tour
              </div>
              <button
                type="button"
                onClick={closeTour}
                className="flex h-9 w-9 items-center justify-center rounded-full text-[var(--text-muted)] transition hover:bg-[var(--surface-strong)] hover:text-[var(--text-primary)]"
                aria-label="Close guided tour"
              >
                <X size={17} />
              </button>
            </div>
            <h2 id="guided-tour-title" className="text-xl font-extrabold">
              {isShowingAnalysis ? 'Review your skill analysis' : step.title}
            </h2>
            <p className="mt-2 text-sm leading-6 text-[var(--text-secondary)]">
              {isShowingAnalysis
                ? 'Your current strengths and skill gaps are shown here. Generate a learning roadmap to turn the gaps into a step-by-step plan.'
                : step.description}
            </p>
            {!targetRect ? (
              <p className="mt-3 text-xs text-[var(--text-muted)]">Finding this part of the page…</p>
            ) : null}
            <div className="mt-5 flex items-center justify-between gap-3">
              <span className="text-xs font-semibold text-[var(--text-muted)]">{activeStep + 1} of {steps.length}</span>
              <div className="flex items-center gap-2">
                {activeStep > 0 ? (
                  <button type="button" onClick={() => goToStep(activeStep - 1)} className="btn-secondary !px-3 !py-2.5" aria-label="Previous guide step">
                    <ArrowLeft size={17} />
                  </button>
                ) : null}
                <button type="button" onClick={() => goToStep(activeStep + 1)} className="btn-primary !px-4 !py-2.5">
                  {activeStep === steps.length - 1 ? <><Check size={17} /> Finish</> : <>Next <ArrowRight size={17} /></>}
                </button>
              </div>
            </div>
          </motion.section>
        </motion.div>
      ) : null}
    </AnimatePresence>
  )
}

export default GettingStartedTour
