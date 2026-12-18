import { useEffect, useMemo, useState } from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import { Link } from 'react-router-dom'
import {
  TrendingUp, CheckCircle2, Clock, Flame, PlayCircle, Target, ClipboardCheck, ArrowRight,
  Compass, CalendarDays, Award, Sparkles, RotateCcw, Layers, Gauge,
} from 'lucide-react'
import toast from 'react-hot-toast'
import { roadmapAPI, progressAPI } from '../services/api'
import { EmptyState, LoadingScreen, PageContainer, PageIntro } from '../components/AppShell'
import { useDocumentMeta } from '../hooks/useDocumentMeta'
import RoleArt from '../components/art/RoleArt'
import AnimatedNumber from '../components/AnimatedNumber'

const EASE = [0.22, 1, 0.36, 1]

const fadeUp = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.5, ease: EASE } },
}

const staggerContainer = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { staggerChildren: 0.08 } },
}

const formatDay = (value) => {
  if (!value) return null
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? null : date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
}

/* ------------------------------------------------------------------ */
/* Graphics                                                            */
/* ------------------------------------------------------------------ */

const ProgressRing = ({ percent, size = 168, stroke = 14, children }) => {
  const reduceMotion = useReducedMotion()
  const radius = 70 - stroke / 2
  const circumference = 2 * Math.PI * radius
  const value = Math.max(0, Math.min(100, percent))
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg viewBox="0 0 140 140" className="h-full w-full -rotate-90" aria-hidden="true">
        <defs>
          <linearGradient id="pg-ring" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" style={{ stopColor: 'var(--brand-blue)' }} />
            <stop offset="1" style={{ stopColor: 'var(--brand-green)' }} />
          </linearGradient>
        </defs>
        <circle cx="70" cy="70" r={radius} fill="none" strokeWidth={stroke} className="pg-ring__track" />
        <motion.circle
          cx="70" cy="70" r={radius} fill="none" strokeWidth={stroke} strokeLinecap="round"
          stroke="url(#pg-ring)" strokeDasharray={circumference}
          initial={reduceMotion ? false : { strokeDashoffset: circumference }}
          animate={{ strokeDashoffset: circumference * (1 - value / 100) }}
          transition={{ duration: 1.3, ease: EASE, delay: 0.2 }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">{children}</div>
    </div>
  )
}

/** Magnifier over a chart: the "review" illustration for weak points. */
const ReviewIllustration = () => (
  <svg viewBox="0 0 120 96" className="pg-weak__art" aria-hidden="true">
    <rect x="8" y="14" width="78" height="62" rx="10" className="pg-weak__art-card" />
    <rect x="18" y="26" width="30" height="5" rx="2.5" className="pg-weak__art-line" />
    {[0, 1, 2, 3].map((i) => (
      <rect key={i} x={20 + i * 15} y={66 - [18, 28, 12, 34][i]} width="9" height={[18, 28, 12, 34][i]} rx="2.5"
        style={{ fill: i === 2 ? 'var(--brand-orange)' : 'var(--brand-blue)', opacity: i === 2 ? 1 : 0.35 }} className="pg-weak__bar" />
    ))}
    <g className="pg-weak__lens">
      <circle cx="82" cy="50" r="17" className="pg-weak__lens-glass" />
      <circle cx="82" cy="50" r="17" fill="none" style={{ stroke: 'var(--brand-orange)' }} strokeWidth="4.5" />
      <path d="M94 62 L108 76" style={{ stroke: 'var(--brand-orange)' }} strokeWidth="7" strokeLinecap="round" />
    </g>
    <path d="M100 14 L102 19 L107 21 L102 23 L100 28 L98 23 L93 21 L98 19 Z" style={{ fill: 'var(--brand-lilac)' }} className="pg-weak__spark" />
  </svg>
)

/** Shown when nothing needs review. */
const ClearIllustration = () => (
  <svg viewBox="0 0 120 100" className="mx-auto h-28 w-auto" aria-hidden="true">
    <circle cx="60" cy="52" r="34" style={{ fill: 'rgba(var(--brand-green-rgb), 0.16)' }} />
    <path d="M44 34 H76 V48 C76 58 68 64 60 64 C52 64 44 58 44 48 Z" style={{ fill: 'var(--brand-green)' }} />
    <path d="M44 38 C34 38 34 52 46 52 M76 38 C86 38 86 52 74 52" fill="none" style={{ stroke: 'var(--brand-green)' }} strokeWidth="4" />
    <rect x="55" y="64" width="10" height="10" style={{ fill: 'var(--brand-green)' }} />
    <rect x="46" y="74" width="28" height="7" rx="3" style={{ fill: 'var(--brand-charcoal)' }} />
    <path d="M53 46 L58 51 L67 41" fill="none" stroke="#fff" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
    {[[22, 26, 'var(--brand-orange)'], [98, 30, 'var(--brand-blue)'], [94, 78, 'var(--brand-lilac)']].map(([x, y, color]) => (
      <path key={x} d="M0 -6 L1.6 -1.6 L6 0 L1.6 1.6 L0 6 L-1.6 1.6 L-6 0 L-1.6 -1.6 Z" transform={`translate(${x} ${y})`} style={{ fill: color }} className="pg-weak__spark" />
    ))}
  </svg>
)

/** One segment per roadmap skill, coloured by its real status. */
const SkillSegments = ({ nodes, statusByNode }) => (
  <div className="pg-segments" role="img" aria-label={`${nodes.filter((node) => statusByNode.get(String(node.id)) === 'completed').length} of ${nodes.length} skills completed`}>
    {nodes.map((node, index) => {
      const status = statusByNode.get(String(node.id)) || 'todo'
      return (
        <motion.span
          key={node.id ?? index}
          className={`pg-segments__item is-${status === 'completed' ? 'done' : status === 'in_progress' ? 'active' : 'todo'}`}
          title={`${node.skill_name || node.title || `Skill ${index + 1}`}: ${status === 'completed' ? 'completed' : status === 'in_progress' ? 'in progress' : 'not started'}`}
          initial={{ scaleY: 0.2, opacity: 0 }}
          animate={{ scaleY: 1, opacity: 1 }}
          transition={{ duration: 0.35, delay: 0.25 + Math.min(index, 20) * 0.04, ease: EASE }}
        />
      )
    })}
  </div>
)

/* ------------------------------------------------------------------ */
/* Copy driven by real data only                                       */
/* ------------------------------------------------------------------ */

const momentumLine = (completedThisWeek, overallPercent) => {
  if (completedThisWeek >= 3) return `${completedThisWeek} skills mastered this week. You're on a roll, keep the streak alive!`
  if (completedThisWeek > 0) return `${completedThisWeek} ${completedThisWeek === 1 ? 'skill' : 'skills'} mastered this week. Every skill you finish compounds.`
  if (overallPercent > 0) return "You've already built real progress. One focused session today restarts your momentum."
  return 'Your journey starts with a single skill. Pick one below and take the first step today.'
}

const milestoneFor = (percent) => {
  if (percent >= 100) return { label: 'Path complete', tone: 'green', icon: Award }
  if (percent >= 75) return { label: 'Almost there', tone: 'green', icon: Flame }
  if (percent >= 50) return { label: 'Over halfway', tone: 'blue', icon: TrendingUp }
  if (percent > 0) return { label: 'Great start', tone: 'lilac', icon: Sparkles }
  return { label: 'Ready to begin', tone: 'orange', icon: Compass }
}

/* ------------------------------------------------------------------ */

const ProgressPage = () => {
  useDocumentMeta({
    title: 'Progress | NextStep AI',
    description: 'Track roadmap completion, current activity, and learning progress across the platform.',
    robots: 'noindex, follow',
  })

  const [roadmaps, setRoadmaps] = useState([])
  const [weeklyInsights, setWeeklyInsights] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchProgress()
  }, [])

  const fetchProgress = async () => {
    try {
      const { data } = await roadmapAPI.getAll()
      const weeklyInsightsResponse = await progressAPI.getWeeklyInsights()
      const roadmapsWithProgress = await Promise.all(
        data.map(async (roadmap) => {
          try {
            const progressResponse = await progressAPI.getRoadmapProgress(roadmap.id)
            const progressData = progressResponse.data?.node_progress || progressResponse.data || []
            return { ...roadmap, progress: Array.isArray(progressData) ? progressData : [] }
          } catch (error) {
            return { ...roadmap, progress: [] }
          }
        }),
      )
      setRoadmaps(roadmapsWithProgress)
      setWeeklyInsights(weeklyInsightsResponse.data)
    } catch (error) {
      toast.error('Failed to load progress')
    } finally {
      setLoading(false)
    }
  }

  const enriched = useMemo(() => roadmaps.map((roadmap) => {
    const nodes = Array.isArray(roadmap.nodes) ? roadmap.nodes : []
    const statusByNode = new Map((roadmap.progress || []).map((item) => [String(item.node_id), item.status]))
    const completed = nodes.filter((node) => statusByNode.get(String(node.id)) === 'completed').length
    const inProgress = nodes.filter((node) => statusByNode.get(String(node.id)) === 'in_progress').length
    const percent = nodes.length ? Math.round((completed / nodes.length) * 100) : 0
    return { ...roadmap, nodes, statusByNode, completed, inProgress, total: nodes.length, percent }
  }), [roadmaps])

  const overall = useMemo(() => {
    const total = enriched.reduce((sum, item) => sum + item.total, 0)
    const done = enriched.reduce((sum, item) => sum + item.completed, 0)
    return { total, done, percent: total ? Math.round((done / total) * 100) : 0 }
  }, [enriched])

  if (loading) {
    return <LoadingScreen label="Loading progress data..." />
  }

  const stats = weeklyInsights?.stats || {}
  const weakPoints = weeklyInsights?.weak_points || []
  const assignments = weeklyInsights?.weekly_assignments || []
  const weekStart = formatDay(weeklyInsights?.week_range?.start)
  const weekEnd = formatDay(weeklyInsights?.week_range?.end)
  const continueTarget = weakPoints[0]?.roadmap_id || enriched.find((item) => item.percent < 100)?.id

  return (
    <PageContainer>
      <PageIntro
        eyebrow="Learning Progress"
        title="Track your journey"
        description="See how far you've come, what to review next, and keep your weekly momentum going."
      />

      {roadmaps.length === 0 ? (
        <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}>
          <EmptyState
            icon={TrendingUp}
            title="No progress yet"
            description="Start a roadmap to begin tracking your learning performance."
            action={<Link to="/analyze" className="btn-primary">Create your first roadmap</Link>}
          />
        </motion.div>
      ) : (
        <motion.div variants={staggerContainer} initial="hidden" animate="visible" className="space-y-6 sm:space-y-8">
          {/* ---------- Momentum hero ---------- */}
          <motion.section variants={fadeUp} className="pg-hero" aria-labelledby="pg-hero-title">
            <div className="pg-hero__glow" aria-hidden="true" />
            <div className="relative grid items-center gap-8 lg:grid-cols-[1fr_auto]">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="pg-chip pg-chip--light"><Target size={13} aria-hidden="true" /> Weekly insights</span>
                  {weekStart && weekEnd ? (
                    <span className="pg-chip pg-chip--ghost"><CalendarDays size={13} aria-hidden="true" /> {weekStart} – {weekEnd}</span>
                  ) : null}
                </div>
                <h2 id="pg-hero-title" className="mt-4 text-2xl font-extrabold leading-tight tracking-tight text-white sm:text-4xl">
                  {weeklyInsights?.summary?.headline || 'Your learning momentum'}
                </h2>
                {weeklyInsights?.summary?.message ? (
                  <p className="mt-3 max-w-2xl text-base leading-relaxed text-white/75">{weeklyInsights.summary.message}</p>
                ) : null}
                <p className="pg-hero__motivation mt-5">
                  <Flame size={18} aria-hidden="true" />
                  <span>{momentumLine(stats.completed_this_week || 0, overall.percent)}</span>
                </p>
                <div className="mt-6 flex flex-wrap gap-3">
                  {continueTarget ? (
                    <Link to={`/roadmap/${continueTarget}`} className="btn-primary">
                      Continue learning <ArrowRight size={16} aria-hidden="true" />
                    </Link>
                  ) : null}
                  <Link to="/roadmaps" className="btn-secondary btn-on-dark">View all paths</Link>
                </div>
              </div>

              <div className="flex flex-col items-center gap-3 justify-self-center lg:justify-self-end">
                <ProgressRing percent={overall.percent}>
                  <AnimatedNumber value={overall.percent} suffix="%" duration={1.3} className="pg-num text-4xl font-extrabold text-white" />
                  <span className="mt-0.5 text-[0.7rem] font-bold uppercase tracking-[0.16em] text-white/60">Overall</span>
                </ProgressRing>
                <p className="text-sm text-white/75">
                  <strong className="text-white">{overall.done}</strong> of {overall.total} skills mastered
                </p>
              </div>
            </div>
          </motion.section>

          {/* ---------- Stat tiles ---------- */}
          <motion.div variants={fadeUp} className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
            {[
              { icon: CheckCircle2, label: 'Mastered this week', value: stats.completed_this_week ?? 0, tone: 'green', hint: 'skills completed' },
              { icon: Layers, label: 'Active paths', value: stats.active_roadmaps ?? 0, tone: 'blue', hint: 'roadmaps in progress' },
              { icon: PlayCircle, label: 'Lessons watched', value: stats.videos_watched_total ?? 0, tone: 'lilac', hint: 'videos so far' },
              { icon: Gauge, label: 'To review', value: weakPoints.length, tone: 'orange', hint: weakPoints.length ? 'skills need attention' : 'nothing pending' },
            ].map((item) => (
              <div key={item.label} className={`pg-stat pg-stat--${item.tone}`}>
                <span className={`pg-stat__icon ns-tint-${item.tone}`}><item.icon size={20} aria-hidden="true" /></span>
                <p className="pg-stat__label">{item.label}</p>
                <AnimatedNumber value={item.value} className="pg-num pg-stat__value" />
                <p className="pg-stat__hint">{item.hint}</p>
              </div>
            ))}
          </motion.div>

          {/* ---------- Weak points ---------- */}
          <motion.section variants={fadeUp} className={`pg-weak ${weakPoints.length ? '' : 'is-clear'}`} aria-labelledby="pg-weak-title">
            <header className="pg-weak__header">
              <div className="min-w-0">
                <span className="pg-chip pg-chip--orange">
                  <RotateCcw size={13} aria-hidden="true" /> Focus area
                </span>
                <h2 id="pg-weak-title" className="mt-3 flex flex-wrap items-center gap-3 text-2xl font-extrabold tracking-tight sm:text-3xl">
                  Weak Points to Review
                  {weakPoints.length ? <span className="pg-weak__count">{weakPoints.length}</span> : null}
                </h2>
                <p className="mt-2 max-w-xl text-sm leading-relaxed text-[var(--text-secondary)] sm:text-base">
                  {weakPoints.length
                    ? 'These unfinished skills are holding your roadmap back. Clear them one at a time. Small wins add up fast.'
                    : 'Every skill in your active paths is on track. Brilliant work!'}
                </p>
              </div>
              {weakPoints.length ? <ReviewIllustration /> : null}
            </header>

            {weakPoints.length ? (
              <ol className="mt-6 grid gap-4 md:grid-cols-2">
                {weakPoints.map((item, index) => (
                  <motion.li
                    key={`${item.roadmap_id}-${item.skill_name}-${index}`}
                    initial={{ opacity: 0, y: 14 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.4, delay: 0.3 + index * 0.08, ease: EASE }}
                    className="pg-weak-card group"
                  >
                    <div className="flex items-start gap-3">
                      <span className="pg-weak-card__rank" aria-hidden="true">{index + 1}</span>
                      <div className="min-w-0 flex-1">
                        <h3 className="text-lg font-extrabold leading-snug text-[var(--text-primary)]">{item.skill_name}</h3>
                        {item.title && item.title !== item.skill_name ? (
                          <p className="mt-0.5 text-sm text-[var(--text-secondary)]">{item.title}</p>
                        ) : null}
                        <div className="mt-3 flex flex-wrap gap-2">
                          <span className="pg-tag">
                            <span className="pg-tag__art" aria-hidden="true"><RoleArt title={item.target_role} seed={item.roadmap_id} /></span>
                            {item.target_role}
                          </span>
                          {item.level ? <span className="pg-tag">{item.level}</span> : null}
                          {item.estimated_time ? <span className="pg-tag"><Clock size={12} aria-hidden="true" /> {item.estimated_time}</span> : null}
                        </div>
                      </div>
                    </div>

                    {item.recommendation ? (
                      <div className="pg-weak-card__tip">
                        <Sparkles size={15} aria-hidden="true" />
                        <p>{item.recommendation}</p>
                      </div>
                    ) : null}

                    <Link to={`/roadmap/${item.roadmap_id}`} className="pg-weak-card__cta">
                      Review now <ArrowRight size={15} aria-hidden="true" />
                    </Link>
                  </motion.li>
                ))}
              </ol>
            ) : (
              <div className="mt-4 rounded-3xl border border-[var(--border-soft)] bg-[var(--surface)] px-6 py-8 text-center">
                <ClearIllustration />
                <p className="mt-3 text-lg font-extrabold">No weak points right now</p>
                <p className="mt-1 text-sm text-[var(--text-secondary)]">Keep going and your next milestone will be here before you know it.</p>
              </div>
            )}
          </motion.section>

          {/* ---------- Weekly mini projects ---------- */}
          {assignments.length ? (
            <motion.section variants={fadeUp} className="pg-panel" aria-labelledby="pg-projects-title">
              <div className="mb-6 flex items-center gap-4">
                <span className="pg-stat__icon ns-tint-green"><ClipboardCheck size={22} aria-hidden="true" /></span>
                <div>
                  <h2 id="pg-projects-title" className="text-xl font-extrabold sm:text-2xl">Weekly mini projects</h2>
                  <p className="mt-0.5 text-sm text-[var(--text-secondary)]">Practical assignments that turn knowledge into skill.</p>
                </div>
              </div>
              <div className="grid gap-4 md:grid-cols-2">
                {assignments.map((item) => {
                  const status = item.mentor_review_status || 'Not submitted'
                  return (
                    <article key={item.task_id} className="pg-project">
                      <p className="pg-eyebrow" style={{ color: 'var(--brand-blue)' }}>{item.target_role}</p>
                      <h3 className="mt-1.5 text-lg font-extrabold leading-snug">{item.title}</h3>
                      {item.deliverable ? <p className="mt-3 text-sm leading-relaxed text-[var(--text-secondary)]">{item.deliverable}</p> : null}
                      {item.revision_step ? (
                        <div className="mt-4 rounded-2xl border border-[var(--border-soft)] bg-[var(--surface-strong)] px-4 py-3 text-sm leading-relaxed text-[var(--text-secondary)]">
                          {item.revision_step}
                        </div>
                      ) : null}
                      <div className="mt-auto flex items-center justify-between gap-3 border-t border-[var(--border-soft)] pt-4">
                        <span className="text-xs font-bold text-[var(--text-muted)]">Review status</span>
                        <span className="pg-tag capitalize">{String(status).replace(/_/g, ' ').toLowerCase()}</span>
                      </div>
                    </article>
                  )
                })}
              </div>
            </motion.section>
          ) : null}

          {/* ---------- Roadmap progress cards ---------- */}
          <motion.section variants={fadeUp} aria-labelledby="pg-paths-title">
            <div className="mb-4 flex items-end justify-between gap-3">
              <div>
                <h2 id="pg-paths-title" className="text-xl font-extrabold sm:text-2xl">Your learning paths</h2>
                <p className="mt-0.5 text-sm text-[var(--text-secondary)]">Every bar is one skill: green is mastered, orange is in progress.</p>
              </div>
            </div>

            <div className="grid gap-5 xl:grid-cols-2">
              {enriched.map((roadmap, index) => {
                const milestone = milestoneFor(roadmap.percent)
                return (
                  <motion.article
                    key={roadmap.id}
                    initial={{ opacity: 0, y: 18 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.45, delay: 0.15 + Math.min(index, 6) * 0.07, ease: EASE }}
                    className="pg-path group"
                  >
                    <Link to={`/roadmap/${roadmap.id}`} className="art-frame pg-path__art" tabIndex={-1} aria-hidden="true">
                      <RoleArt title={roadmap.target_role} seed={roadmap.id} />
                      <span className={`art-chip left-3 top-3 pg-milestone pg-milestone--${milestone.tone}`}>
                        <milestone.icon size={13} aria-hidden="true" /> {milestone.label}
                      </span>
                    </Link>

                    <div className="flex min-w-0 flex-1 flex-col p-5 sm:p-6">
                      <div className="flex items-start justify-between gap-4">
                        <div className="min-w-0">
                          <h3 className="text-xl font-extrabold leading-tight">
                            <Link to={`/roadmap/${roadmap.id}`} className="transition-colors hover:text-[var(--brand-blue)]">{roadmap.target_role}</Link>
                          </h3>
                          {roadmap.created_at ? (
                            <p className="mt-1 inline-flex items-center gap-1.5 text-sm text-[var(--text-secondary)]">
                              <CalendarDays size={14} aria-hidden="true" /> Started {new Date(roadmap.created_at).toLocaleDateString()}
                            </p>
                          ) : null}
                        </div>
                        <div className="shrink-0 text-right">
                          <AnimatedNumber value={roadmap.percent} suffix="%" className="pg-num block text-3xl font-extrabold text-[var(--brand-blue)]" />
                          <span className="text-xs font-bold text-[var(--text-muted)]">complete</span>
                        </div>
                      </div>

                      {roadmap.total ? (
                        <div className="mt-5">
                          <SkillSegments nodes={roadmap.nodes} statusByNode={roadmap.statusByNode} />
                        </div>
                      ) : null}

                      <dl className="mt-5 grid grid-cols-3 gap-2">
                        {[
                          { label: 'Mastered', value: roadmap.completed, tone: 'green', icon: CheckCircle2 },
                          { label: 'Active', value: roadmap.inProgress, tone: 'orange', icon: Clock },
                          { label: 'Skills', value: roadmap.total, tone: 'lilac', icon: Layers },
                        ].map((item) => (
                          <div key={item.label} className="pg-mini">
                            <dt className="flex items-center gap-1.5">
                              <item.icon size={13} style={{ color: `var(--brand-${item.tone})` }} aria-hidden="true" />
                              {item.label}
                            </dt>
                            <dd className="pg-num">{item.value}</dd>
                          </div>
                        ))}
                      </dl>

                      <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-soft)] pt-4">
                        {roadmap.percent >= 100 ? (
                          <Link to="/certificates" className="inline-flex min-h-11 items-center gap-2 text-sm font-bold text-[var(--brand-green)] hover:underline">
                            <Award size={16} aria-hidden="true" /> Get your certificate
                          </Link>
                        ) : (
                          <span className="text-sm text-[var(--text-secondary)]">
                            {roadmap.total - roadmap.completed} {roadmap.total - roadmap.completed === 1 ? 'skill' : 'skills'} to go
                          </span>
                        )}
                        <Link to={`/roadmap/${roadmap.id}`} className="inline-flex min-h-11 items-center gap-2 text-sm font-bold text-[var(--brand-blue)] transition-colors hover:text-[var(--brand-orange)]">
                          {roadmap.percent >= 100 ? 'Review path' : roadmap.completed ? 'Continue' : 'Start path'}
                          <ArrowRight size={16} className="transition-transform group-hover:translate-x-1 motion-reduce:transform-none" aria-hidden="true" />
                        </Link>
                      </div>
                    </div>
                  </motion.article>
                )
              })}
            </div>
          </motion.section>
        </motion.div>
      )}
    </PageContainer>
  )
}

export default ProgressPage
