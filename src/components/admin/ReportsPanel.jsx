import { useCallback, useEffect, useState } from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import { Award, BarChart3, BookOpen, CalendarRange, ClipboardCheck, FileSearch, GraduationCap, Map, RefreshCw, Target, TrendingUp, UserPlus } from 'lucide-react'
import toast from 'react-hot-toast'
import { adminAPI } from '../../services/api'
import { AdminSectionHeader, AdminStatCard, SkeletonCards } from './AdminUI'
import { apiErrorMessage } from './adminErrors'

const toInput = (date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
const rangeOfDays = (days) => {
  const to = new Date()
  const from = new Date(to)
  from.setDate(from.getDate() - (days - 1))
  return { from: toInput(from), to: toInput(to) }
}
const PRESETS = [[7, '7 days'], [30, '30 days'], [90, '90 days']]
const PALETTE = ['var(--brand-blue)', 'var(--brand-orange)', 'var(--brand-green)', 'var(--brand-lilac)', 'var(--brand-sky)']

const ReportsPanel = () => {
  const reduceMotion = useReducedMotion()
  const [range, setRange] = useState(() => rangeOfDays(30))
  const [draft, setDraft] = useState(range)
  const [report, setReport] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      setReport((await adminAPI.getReports(range)).data)
    } catch (err) {
      const message = apiErrorMessage(err, 'Failed to load report')
      setError(message)
      toast.error(message)
    } finally {
      setLoading(false)
    }
  }, [range])

  useEffect(() => { load() }, [load])

  const applyPreset = (days) => {
    const next = rangeOfDays(days)
    setDraft(next)
    setRange(next)
  }

  const percentOrNull = (value) => (value == null ? 'No attempts' : `${value}%`)
  const metrics = report ? [
    { label: 'Registrations', value: report.registrations?.total ?? 0, icon: UserPlus, tone: 'blue' },
    { label: 'Roadmaps created', value: report.learning?.roadmaps_created ?? 0, icon: Map, tone: 'lilac' },
    { label: 'Roadmaps completed', value: report.learning?.roadmaps_completed ?? 0, icon: Target, tone: 'green' },
    { label: 'Course enrollments', value: report.learning?.course_enrollments ?? 0, icon: BookOpen, tone: 'blue' },
    { label: 'Course completions', value: report.learning?.course_completions ?? 0, icon: GraduationCap, tone: 'green' },
    { label: 'Quiz attempts', value: report.quizzes?.attempts ?? 0, icon: ClipboardCheck, tone: 'orange' },
    { label: 'Quiz pass rate', value: percentOrNull(report.quizzes?.pass_rate), icon: TrendingUp, tone: 'green' },
    { label: 'Average quiz score', value: percentOrNull(report.quizzes?.average_score_percent), icon: BarChart3, tone: 'lilac' },
    { label: 'Resume analyses', value: report.resume_analyses ?? 0, icon: FileSearch, tone: 'blue' },
    { label: 'Certificates issued', value: report.certificates_issued ?? 0, icon: Award, tone: 'orange' },
  ] : []

  const days = report?.registrations?.by_day || []
  const maxDay = Math.max(1, ...days.map((day) => day.count || 0))
  const roles = report?.popular_career_roles || []
  const maxRole = Math.max(1, ...roles.map((role) => role.count || 0))

  return (
    <div>
      <AdminSectionHeader icon={BarChart3} tone="blue" title="Reports" description="Platform growth and learning outcomes for the selected period." />

      <div className="admin-subpanel mb-6 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div className="flex flex-wrap gap-2">
          {PRESETS.map(([daysCount, label]) => {
            const preset = rangeOfDays(daysCount)
            const active = preset.from === range.from && preset.to === range.to
            return <button key={daysCount} type="button" className="admin-chip" aria-pressed={active} onClick={() => applyPreset(daysCount)}>Last {label}</button>
          })}
        </div>
        <form className="flex flex-wrap items-end gap-3" onSubmit={(event) => { event.preventDefault(); setRange(draft) }}>
          <label className="grid gap-1 text-xs font-semibold">From
            <input required type="date" className="input-field !py-2.5" value={draft.from} max={draft.to} onChange={(event) => setDraft({ ...draft, from: event.target.value })} />
          </label>
          <label className="grid gap-1 text-xs font-semibold">To
            <input required type="date" className="input-field !py-2.5" value={draft.to} min={draft.from} onChange={(event) => setDraft({ ...draft, to: event.target.value })} />
          </label>
          <button type="submit" className="btn-primary !py-2.5" disabled={loading}><CalendarRange size={16} /> Apply</button>
        </form>
      </div>

      {error ? (
        <div role="alert" className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-red-500/30 bg-red-500/5 p-4 text-sm font-semibold">
          <span>{error}</span>
          <button type="button" className="btn-secondary !py-2" onClick={load}><RefreshCw size={15} /> Try again</button>
        </div>
      ) : null}

      {loading && !report ? <SkeletonCards count={6} /> : null}

      {report ? (
        <div className={`space-y-6 transition-opacity ${loading ? 'opacity-60' : ''}`}>
          {report.range ? <p className="text-sm text-[var(--text-secondary)]">Showing <strong>{report.range.from}</strong> to <strong>{report.range.to}</strong></p> : null}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-5">
            {metrics.map((metric, index) => <AdminStatCard key={`${metric.label}-${range.from}-${range.to}`} {...metric} index={index} />)}
          </div>

          <div className="grid gap-6 xl:grid-cols-[1.4fr_1fr]">
            <section className="admin-subpanel">
              <div className="mb-4 flex items-baseline justify-between">
                <h3 className="font-bold">Registrations by day</h3>
                <span className="text-xs text-[var(--text-muted)]">Peak {Math.max(0, ...days.map((day) => day.count || 0))}/day</span>
              </div>
              {days.length ? (
                <>
                  <div className="admin-col-chart" role="img" aria-label={`Registrations per day, ${days.length} days, peak ${maxDay}`}>
                    {days.map((day, index) => (
                      <motion.div
                        key={day.date}
                        className="admin-col-chart__bar"
                        style={{ height: `${Math.max(3, ((day.count || 0) / maxDay) * 100)}%`, opacity: day.count ? 1 : 0.35 }}
                        initial={reduceMotion ? false : { scaleY: 0 }}
                        animate={{ scaleY: 1 }}
                        transition={{ delay: Math.min(index * 0.015, 0.6), duration: 0.5, ease: 'easeOut' }}
                        title={`${day.date}: ${day.count}`}
                      />
                    ))}
                  </div>
                  <div className="mt-2 flex justify-between text-[11px] text-[var(--text-muted)]">
                    <span>{days[0]?.date}</span><span>{days[days.length - 1]?.date}</span>
                  </div>
                </>
              ) : <p className="py-10 text-center text-sm text-[var(--text-muted)]">No registrations in this date range.</p>}
            </section>

            <section className="admin-subpanel">
              <h3 className="mb-4 font-bold">Popular career roles</h3>
              {roles.length ? (
                <ul className="space-y-3">
                  {roles.map((item, index) => (
                    <li key={item.role}>
                      <div className="mb-1 flex justify-between gap-2 text-sm"><span className="truncate font-semibold">{item.role}</span><span className="font-bold tabular-nums">{item.count}</span></div>
                      <div className="admin-bar-track">
                        <motion.div className="admin-bar-fill" style={{ width: `${(item.count / maxRole) * 100}%`, background: PALETTE[index % PALETTE.length] }} initial={reduceMotion ? false : { scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ delay: 0.1 + index * 0.08, duration: 0.6, ease: 'easeOut' }} />
                      </div>
                    </li>
                  ))}
                </ul>
              ) : <p className="py-10 text-center text-sm text-[var(--text-muted)]">No career roles were used in this date range.</p>}
            </section>
          </div>
        </div>
      ) : null}
    </div>
  )
}

export default ReportsPanel
