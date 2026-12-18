import { useEffect, useRef, useState } from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import {
  AlertTriangle,
  ArrowRight,
  Briefcase,
  Check,
  CheckCircle2,
  FileText,
  Pencil,
  RefreshCw,
  ScanSearch,
  Sparkles,
  Target,
  Upload,
} from 'lucide-react'
import ElapsedTime from './ElapsedTime'

/*
 * The analyze endpoint is one synchronous request: the browser can
 * measure the upload, but the server-side steps (PDF parsing, AI skill
 * extraction, profile analysis, recommendations) run together and finish
 * together. So: stage 1 shows real upload progress; stages 2–5 stay
 * "in progress" as a group and only tick when the response arrives.
 */
const UPLOAD_STAGE = { id: 'upload', label: 'Uploading your resume', icon: Upload }
const SERVER_STAGES = [
  { id: 'extract', label: 'Extracting resume information', icon: FileText },
  { id: 'identify', label: 'Identifying skills and experience', icon: ScanSearch },
  { id: 'analyze', label: 'Analyzing your career profile', icon: Briefcase },
  { id: 'recommend', label: 'Preparing personalized recommendations', icon: Sparkles },
]

const SLOW_AFTER_MS = 25000
const MAX_CHIPS = 12

const formatBytes = (bytes) => {
  if (!Number.isFinite(bytes)) return ''
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

const isKnown = (value) => typeof value === 'string' && value.trim() !== '' && value !== 'Not specified'

/* ------------------------------------------------------------------ */

const DOC_SECTIONS = [
  { pos: 0.3, lines: ['92%', '78%', '85%'] },
  { pos: 0.5, chips: [28, 22, 34, 18, 26] },
  { pos: 0.68, lines: ['88%', '70%', '80%'] },
  { pos: 0.86, lines: ['74%', '60%'] },
]

/** Abstract page layout — represents the uploaded file without inventing its contents. */
export const ResumeDocumentPreview = ({ phase, fileName, fileSize }) => {
  const reduceMotion = useReducedMotion()
  const scanning = phase === 'uploading' || phase === 'processing'

  return (
    <div className="space-y-3">
      <div className={`ns-doc-stage ${scanning ? 'ns-scanning' : ''}`.trim()}>
        <span className="ns-corner ns-corner--tl" aria-hidden="true" />
        <span className="ns-corner ns-corner--tr" aria-hidden="true" />
        <span className="ns-corner ns-corner--bl" aria-hidden="true" />
        <span className="ns-corner ns-corner--br" aria-hidden="true" />

        {[
          { left: '14%', top: '62%', delay: '0s' },
          { left: '84%', top: '40%', delay: '1.1s' },
          { left: '22%', top: '28%', delay: '2.2s' },
          { left: '78%', top: '76%', delay: '0.6s' },
          { left: '90%', top: '18%', delay: '1.7s' },
        ].map((particle) => (
          <span
            key={`${particle.left}-${particle.top}`}
            className="ns-particle"
            style={{ left: particle.left, top: particle.top, animationDelay: particle.delay }}
            aria-hidden="true"
          />
        ))}

        <div
          className={`ns-doc ${phase === 'complete' ? 'ns-doc--complete' : ''} ${phase === 'error' ? 'ns-doc--error' : ''}`.trim()}
          role="img"
          aria-label={scanning ? `Scanning ${fileName || 'your resume'}` : `Preview of ${fileName || 'your resume'}`}
        >
          {/* Header block: name + contact line */}
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 shrink-0 rounded-full bg-[var(--surface-strong)]" />
            <div className="flex-1 space-y-1.5">
              <div className="ns-doc__line" style={{ width: '62%', height: 9 }} />
              <div className="ns-doc__line" style={{ width: '84%' }} />
            </div>
          </div>

          {DOC_SECTIONS.map((section) => (
            <div key={section.pos} className="ns-doc__section" style={{ '--ns-pos': section.pos }}>
              <span className="ns-doc__highlight" />
              <div className="ns-doc__section-title" />
              {section.lines ? (
                <div className="space-y-1.5">
                  {section.lines.map((width, index) => (
                    <div key={index} className="ns-doc__line" style={{ width }} />
                  ))}
                </div>
              ) : (
                <div className="flex flex-wrap gap-1.5">
                  {section.chips.map((width, index) => (
                    <div key={index} className="ns-doc__line" style={{ width: `${width}%`, height: 9 }} />
                  ))}
                </div>
              )}
            </div>
          ))}

          {scanning ? <div className="ns-beam" aria-hidden="true" /> : null}

          {phase === 'complete' ? (
            <motion.div
              initial={reduceMotion ? false : { scale: 0.4, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ type: 'spring', stiffness: 260, damping: 18 }}
              className="absolute bottom-3 right-3 flex h-9 w-9 items-center justify-center rounded-full bg-[var(--brand-green)] text-white shadow-lg"
              aria-hidden="true"
            >
              <Check size={18} strokeWidth={3} />
            </motion.div>
          ) : null}
        </div>
      </div>

      {fileName ? (
        <p className="flex items-center justify-center gap-2 text-center text-xs font-semibold text-[var(--text-secondary)]">
          <FileText size={14} className="shrink-0 text-[var(--brand-blue)]" />
          <span className="truncate">{fileName}</span>
          {fileSize ? <span className="shrink-0 text-[var(--text-muted)]">· {formatBytes(fileSize)}</span> : null}
        </p>
      ) : null}
    </div>
  )
}

/* ------------------------------------------------------------------ */

const StageRow = ({ stage, status, children }) => {
  const Icon = stage.icon
  return (
    <li className={`ns-stage ns-stage--${status}`} aria-current={status === 'active' ? 'step' : undefined}>
      <span className="ns-stage__icon" aria-hidden="true">
        {status === 'done' ? (
          <motion.span initial={{ scale: 0.3 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 320, damping: 18 }}>
            <Check size={16} strokeWidth={3} />
          </motion.span>
        ) : status === 'error' ? <AlertTriangle size={15} /> : <Icon size={15} />}
      </span>
      <div className="min-w-0 flex-1 pt-1">
        <p className="text-sm font-bold text-[var(--text-primary)]">
          {stage.label}
          <span className="sr-only">
            {status === 'done' ? ' — complete' : status === 'active' ? ' — in progress' : status === 'error' ? ' — failed' : ' — waiting'}
          </span>
        </p>
        {children}
      </div>
    </li>
  )
}

export const ResumeAnalysisStages = ({ phase, uploadProgress, failedDuringUpload }) => {
  const uploadStatus = phase === 'uploading'
    ? 'active'
    : phase === 'error' && failedDuringUpload ? 'error' : 'done'

  const serverStatus = phase === 'complete'
    ? 'done'
    : phase === 'processing'
      ? 'active'
      : phase === 'error' && !failedDuringUpload ? 'error' : 'pending'

  const hasMeasuredUpload = Number.isFinite(uploadProgress) && uploadProgress > 0

  return (
    <ol className="space-y-1.5">
      <li className="list-none">
        {/* Same padding/border box as the server group below, so rows line up */}
        <ol className="rounded-2xl border border-transparent p-1.5">
      <StageRow stage={UPLOAD_STAGE} status={uploadStatus}>
        {uploadStatus === 'active' ? (
          <div className="mt-2 flex items-center gap-3">
            {hasMeasuredUpload ? (
              <>
                <div className="ns-progress-track flex-1">
                  <div className="ns-progress-fill" style={{ transform: `scaleX(${uploadProgress / 100})` }} />
                </div>
                <span className="w-9 text-right text-xs font-bold tabular-nums text-[var(--text-secondary)]">{uploadProgress}%</span>
              </>
            ) : (
              <div className="ns-progress-indeterminate flex-1" />
            )}
          </div>
        ) : null}
      </StageRow>
        </ol>
      </li>

      <li className="list-none">
        <ol
          className={`space-y-1.5 rounded-2xl border border-dashed p-1.5 transition-colors ${
            serverStatus === 'active' ? 'border-[var(--border-strong)]' : 'border-transparent'
          }`}
        >
          {SERVER_STAGES.map((stage) => <StageRow key={stage.id} stage={stage} status={serverStatus} />)}
          {serverStatus === 'active' ? (
            <li className="list-none px-3 pb-1.5 pt-1">
              <div className="ns-progress-indeterminate" />
              <p className="mt-2 text-xs leading-5 text-[var(--text-muted)]">
                These steps run together on our servers and finish at the same time.
              </p>
            </li>
          ) : null}
        </ol>
      </li>
    </ol>
  )
}

/* ------------------------------------------------------------------ */

/** Only renders what the backend returned — never placeholder skills. */
export const DetectedSkills = ({ result, reduceMotion }) => {
  const currentSkills = Array.isArray(result?.current_skills) ? [...new Set(result.current_skills)] : []
  const skillGaps = Array.isArray(result?.skill_gaps) ? result.skill_gaps : []
  const visible = currentSkills.slice(0, MAX_CHIPS)
  const hidden = currentSkills.length - visible.length

  const facts = [
    { label: 'Skills found', value: currentSkills.length, icon: CheckCircle2, tint: 'ns-tint-green' },
    { label: 'Skills to build', value: skillGaps.length, icon: Target, tint: 'ns-tint-orange' },
    isKnown(result?.industry) ? { label: 'Industry', value: result.industry, icon: Briefcase, tint: 'ns-tint-blue' } : null,
    isKnown(result?.experience_level) ? { label: 'Experience level', value: result.experience_level, icon: Sparkles, tint: 'ns-tint-lilac' } : null,
  ].filter(Boolean)

  const item = (index) => (reduceMotion
    ? {}
    : {
        initial: { opacity: 0, y: 8, scale: 0.92 },
        animate: { opacity: 1, y: 0, scale: 1 },
        transition: { delay: 0.15 + index * 0.06, duration: 0.35, ease: 'easeOut' },
      })

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-2.5">
        {facts.map((fact, index) => {
          const Icon = fact.icon
          return (
            <motion.div key={fact.label} {...item(index)} className="flex items-center gap-3 rounded-2xl border border-[var(--border-soft)] bg-[var(--surface)] p-3">
              <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${fact.tint}`}>
                <Icon size={16} />
              </span>
              <span className="min-w-0">
                <span className="block text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">{fact.label}</span>
                <span className="block break-words text-sm font-extrabold leading-5 text-[var(--text-primary)]">{fact.value}</span>
              </span>
            </motion.div>
          )
        })}
      </div>

      {visible.length ? (
        <div>
          <p className="mb-2 text-xs font-bold uppercase tracking-wider text-[var(--brand-green)]">Detected in your resume</p>
          <div className="flex flex-wrap gap-2">
            {visible.map((skill, index) => (
              <motion.span key={skill} {...item(facts.length + index)} className="ns-chip">
                <CheckCircle2 size={13} className="text-[var(--brand-green)]" />
                {skill}
              </motion.span>
            ))}
            {hidden > 0 ? (
              <motion.span {...item(facts.length + visible.length)} className="ns-chip">+{hidden} more</motion.span>
            ) : null}
          </div>
        </div>
      ) : (
        <p className="text-sm leading-6 text-[var(--text-secondary)]">
          No matching skills were detected in this resume. Your full analysis has suggestions on what to add.
        </p>
      )}
    </div>
  )
}

/* ------------------------------------------------------------------ */

/**
 * phase: 'uploading' | 'processing' | 'complete' | 'error'
 */
const ResumeScanner = ({
  phase,
  fileName,
  fileSize,
  uploadProgress,
  failedDuringUpload = false,
  startedAt,
  result,
  error,
  onRetry,
  onEdit,
  onContinue,
}) => {
  const reduceMotion = useReducedMotion()
  const [slow, setSlow] = useState(false)
  const headingRef = useRef(null)
  const running = phase === 'uploading' || phase === 'processing'

  useEffect(() => {
    if (phase !== 'processing') {
      setSlow(false)
      return undefined
    }
    const id = window.setTimeout(() => setSlow(true), SLOW_AFTER_MS)
    return () => window.clearTimeout(id)
  }, [phase])

  // Move focus to the heading when the outcome changes so screen-reader
  // and keyboard users land on the new state.
  useEffect(() => {
    if (phase === 'complete' || phase === 'error') headingRef.current?.focus()
  }, [phase])

  const heading = {
    uploading: 'Uploading your resume',
    processing: 'Analyzing your resume',
    complete: 'Analysis complete',
    error: "We couldn't finish the analysis",
  }[phase]

  return (
    <section className="glass-card !transform-none" aria-labelledby="resume-scanner-heading">
      <div className="ns-scanner">
        <ResumeDocumentPreview phase={phase} fileName={fileName} fileSize={fileSize} />

        <div className="min-w-0">
          <span className="eyebrow">
            <ScanSearch size={14} /> AI resume analysis
          </span>
          <h2
            id="resume-scanner-heading"
            ref={headingRef}
            tabIndex={-1}
            className="mt-3 text-2xl font-extrabold outline-none sm:text-3xl"
            aria-live="polite"
          >
            {heading}
          </h2>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            {running ? (
              <>Elapsed <ElapsedTime startedAt={startedAt} running={running} className="font-bold text-[var(--text-primary)]" /></>
            ) : phase === 'complete'
              ? 'Here is what we found. Your full analysis is ready below.'
              : 'Your resume and details are still here, so you can try again.'}
          </p>

          <div className="mt-5">
            <ResumeAnalysisStages phase={phase} uploadProgress={uploadProgress} failedDuringUpload={failedDuringUpload} />
          </div>

          {slow ? (
            <motion.p
              initial={reduceMotion ? false : { opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              className="mt-4 rounded-2xl border border-[var(--border-soft)] bg-[var(--surface)] p-3 text-xs leading-5 text-[var(--text-secondary)]"
              role="status"
            >
              This is taking longer than usual. Detailed resumes and busy servers can add time — keep this tab open and we&apos;ll show your results as soon as they arrive.
            </motion.p>
          ) : null}

          {phase === 'complete' ? (
            <motion.div
              initial={reduceMotion ? false : { opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4 }}
              className="mt-6 border-t border-[var(--border-soft)] pt-5"
            >
              <DetectedSkills result={result} reduceMotion={reduceMotion} />
              <button type="button" onClick={onContinue} className="btn-primary mt-6 w-full justify-center py-3.5">
                View full analysis <ArrowRight size={18} />
              </button>
            </motion.div>
          ) : null}

          {phase === 'error' ? (
            <motion.div
              initial={reduceMotion ? false : { opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="mt-6 rounded-2xl border border-red-500/30 bg-red-500/5 p-4"
              role="alert"
            >
              <p className="flex items-start gap-2 text-sm font-semibold text-[var(--text-primary)]">
                <AlertTriangle size={18} className="mt-0.5 shrink-0 text-red-500" />
                {error || 'Analysis failed'}
              </p>
              <div className="mt-4 flex flex-col gap-3 sm:flex-row">
                <button type="button" onClick={onRetry} className="btn-primary flex-1 justify-center py-3">
                  <RefreshCw size={17} /> Try again
                </button>
                <button type="button" onClick={onEdit} className="btn-secondary flex-1 justify-center py-3">
                  <Pencil size={16} /> Edit details
                </button>
              </div>
            </motion.div>
          ) : null}
        </div>
      </div>
    </section>
  )
}

export default ResumeScanner
