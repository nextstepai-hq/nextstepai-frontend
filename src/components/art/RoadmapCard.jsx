import { Link } from 'react-router-dom'
import { motion, useReducedMotion } from 'framer-motion'
import { ArrowRight, CalendarDays, CheckCircle2, Layers, Trash2 } from 'lucide-react'
import RoleArt from './RoleArt'

/**
 * Real progress only: the API attaches completed_count (from the progress
 * collection). Without it we show no bar rather than a guessed 0%.
 */
export const roadmapProgress = (roadmap) => {
  const total = Array.isArray(roadmap?.nodes) ? roadmap.nodes.length : 0
  const known = Number.isFinite(roadmap?.completed_count)
  const done = known ? Math.min(roadmap.completed_count, total) : 0
  return { total, done, known, percent: total && known ? Math.round((done / total) * 100) : 0 }
}

const formatDate = (value) => {
  if (!value) return null
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? null : date.toLocaleDateString()
}

/**
 * Roadmap card with a role-specific illustration and real progress
 * (computed from the roadmap's own completed nodes).
 */
const RoadmapCard = ({ roadmap, onDelete, dateLabel = 'Created', dateValue }) => {
  const reduceMotion = useReducedMotion()
  const { total, done, known, percent } = roadmapProgress(roadmap)
  const date = formatDate(dateValue ?? roadmap.created_at)
  const href = `/roadmap/${roadmap.id}`
  const finished = total > 0 && done === total

  return (
    <article className="group relative flex h-full flex-col overflow-hidden rounded-[1.5rem] border border-[var(--border-soft)] bg-[var(--surface-elevated)] shadow-[var(--shadow-soft)] transition-[transform,box-shadow] duration-300 hover:-translate-y-1.5 hover:shadow-[var(--shadow-card)] motion-reduce:hover:translate-y-0 sm:rounded-[1.8rem]">
      <Link to={href} className="art-frame block aspect-[16/9]" tabIndex={-1} aria-hidden="true">
        <RoleArt title={roadmap.target_role} seed={roadmap.id} />
        <span className="art-chip left-3 top-3">
          <Layers size={13} aria-hidden="true" />
          {total} {total === 1 ? 'skill' : 'skills'}
        </span>
        {finished ? (
          <span className="art-chip bottom-3 left-3">
            <CheckCircle2 size={13} style={{ color: 'var(--brand-green)' }} aria-hidden="true" />
            Completed
          </span>
        ) : null}
      </Link>

      {onDelete ? (
        <button
          type="button"
          onClick={() => onDelete(roadmap.id)}
          className="absolute right-3 top-3 z-10 flex h-10 w-10 items-center justify-center rounded-full border border-[var(--border-soft)] bg-[var(--surface-elevated)] text-[var(--text-muted)] shadow-sm transition-colors hover:text-red-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-blue)]"
          aria-label={`Delete ${roadmap.target_role} roadmap`}
        >
          <Trash2 size={16} />
        </button>
      ) : null}

      <div className="flex flex-1 flex-col p-4 sm:p-5">
        <h3 className="line-clamp-2 text-lg font-extrabold leading-tight text-[var(--text-primary)] transition-colors group-hover:text-[var(--brand-blue)] sm:text-xl">
          <Link to={href} className="rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-blue)]">
            {roadmap.target_role}
          </Link>
        </h3>
        {date ? (
          <p className="mt-1.5 inline-flex items-center gap-1.5 text-sm text-[var(--text-secondary)]">
            <CalendarDays size={14} aria-hidden="true" /> {dateLabel} {date}
          </p>
        ) : null}

        {known ? (
        <div className="mb-5 mt-4">
          <div className="flex items-center justify-between text-xs font-bold text-[var(--text-secondary)]">
            <span>{done} of {total} done</span>
            <span>{percent}%</span>
          </div>
          <div
            className="mt-1.5 h-2 overflow-hidden rounded-full bg-[var(--surface-strong)]"
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={percent}
            aria-label={`${roadmap.target_role} progress`}
          >
            <motion.div
              className="h-full rounded-full"
              style={{ background: 'linear-gradient(90deg, var(--brand-blue), var(--brand-green))' }}
              initial={reduceMotion ? false : { width: 0 }}
              animate={{ width: `${percent}%` }}
              transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1], delay: 0.2 }}
            />
          </div>
        </div>
        ) : (
          <p className="mb-5 mt-4 text-xs font-bold text-[var(--text-muted)]">Not started yet</p>
        )}

        <div className="mt-auto border-t border-[var(--border-soft)] pt-3 sm:pt-4">
          <Link to={href} className="inline-flex min-h-11 items-center gap-2 text-sm font-bold text-[var(--brand-blue)] transition-colors hover:text-[var(--brand-orange)]">
            <span>{finished ? 'Review path' : done > 0 ? 'Continue path' : 'Start path'}</span>
            <ArrowRight size={16} className="transition-transform group-hover:translate-x-1 motion-reduce:transform-none" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </article>
  )
}

export default RoadmapCard
