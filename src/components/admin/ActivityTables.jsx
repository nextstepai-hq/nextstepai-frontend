import { motion, useReducedMotion } from 'framer-motion'
import { ClipboardList, FileSearch, History, RefreshCw, Search } from 'lucide-react'
import { adminAPI } from '../../services/api'
import { EmptyState } from '../AppShell'
import { AdminSectionHeader, Pager, SkeletonRows, StatusBadge } from './AdminUI'
import usePagedList from './usePagedList'
import { formatDate } from './adminErrors'

const Person = ({ name, sub }) => (
  <div className="flex items-center gap-3">
    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--brand-sky)] text-sm font-bold text-[var(--brand-charcoal)]">
      {(name || '?').charAt(0).toUpperCase()}
    </span>
    <div className="min-w-0">
      <p className="truncate font-semibold">{name || 'Unknown user'}</p>
      {sub ? <p className="truncate text-xs text-[var(--text-muted)]">{sub}</p> : null}
    </div>
  </div>
)

const display = (value) => (value === null || value === undefined || value === '' ? '—' : Array.isArray(value) ? value.join(', ') : typeof value === 'object' ? JSON.stringify(value) : value)

const CONFIG = {
  'resume-analyses': {
    title: 'Resume analyses',
    description: 'Every skill-gap analysis run by learners. Uploaded resumes and raw text are not stored.',
    icon: FileSearch,
    tone: 'blue',
    fetcher: adminAPI.getResumeAnalyses,
    columns: [
      ['Learner', (row) => <Person name={row.user_name} sub={row.user_email} />],
      ['Target role', (row) => <span className="font-semibold">{display(row.target_role)}</span>],
      ['Status', (row) => <StatusBadge status={row.status || 'unknown'} />],
      ['Resume', (row) => (row.has_resume ? 'Uploaded' : 'Goal only')],
      ['Started', (row) => <span className="whitespace-nowrap text-[var(--text-secondary)]">{formatDate(row.started_at, true)}</span>],
    ],
  },
  'quiz-attempts': {
    title: 'Quiz attempts',
    description: 'Server-scored quiz submissions across the platform.',
    icon: ClipboardList,
    tone: 'orange',
    fetcher: adminAPI.getQuizAttempts,
    columns: [
      ['Learner', (row) => <Person name={row.user_name} />],
      ['Quiz', (row) => <span className="font-semibold">{display(row.quiz_title)}</span>],
      ['Score', (row) => {
        const percent = Number(row.percentage)
        return (
          <div className="min-w-[8rem]">
            <div className="flex justify-between text-xs font-bold"><span>{display(row.score)}/{display(row.total)}</span><span>{Number.isFinite(percent) ? `${percent}%` : '—'}</span></div>
            {Number.isFinite(percent) ? (
              <div className="admin-bar-track mt-1 !h-1.5"><div className="admin-bar-fill" style={{ width: `${Math.max(0, Math.min(100, percent))}%`, background: row.passed ? 'var(--brand-green)' : 'var(--brand-orange)' }} /></div>
            ) : null}
          </div>
        )
      }],
      ['Result', (row) => <StatusBadge status={row.passed ? 'passed' : 'failed'} label={row.passed ? 'Passed' : 'Not passed'} />],
      ['Completed', (row) => <span className="whitespace-nowrap text-[var(--text-secondary)]">{formatDate(row.completed_at, true)}</span>],
    ],
  },
  'audit-logs': {
    title: 'Audit log',
    description: 'A durable record of administrative changes.',
    icon: History,
    tone: 'lilac',
    fetcher: adminAPI.getAuditLogs,
    columns: [
      ['Actor', (row) => <Person name={row.actor_name} />],
      ['Action', (row) => <code className="rounded-lg bg-[var(--surface-strong)] px-2 py-1 text-xs font-bold">{display(row.action)}</code>],
      ['Subject', (row) => <span className="text-[var(--text-secondary)]">{display(row.subject_type)}<span className="block truncate font-mono text-[11px] text-[var(--text-muted)]">{display(row.subject_id)}</span></span>],
      ['When', (row) => <span className="whitespace-nowrap text-[var(--text-secondary)]">{formatDate(row.created_at, true)}</span>],
    ],
  },
}

const ActivityTable = ({ kind }) => {
  const config = CONFIG[kind]
  const reduceMotion = useReducedMotion()
  const list = usePagedList(config.fetcher, { label: config.title.toLowerCase() })

  return (
    <div>
      <AdminSectionHeader icon={config.icon} tone={config.tone} title={config.title} description={config.description} />
      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:max-w-sm">
          <Search size={16} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" />
          <input type="search" aria-label={`Search ${config.title.toLowerCase()}`} className="input-field !pl-11" placeholder="Search records" value={list.search} onChange={(event) => list.setSearch(event.target.value)} />
        </div>
        <button type="button" className="btn-secondary !py-2.5" onClick={list.reload}><RefreshCw size={15} className={list.loading ? 'animate-spin' : ''} /> Refresh</button>
      </div>

      {list.error ? (
        <div role="alert" className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-red-500/30 bg-red-500/5 p-4 text-sm font-semibold">
          <span>{list.error}</span>
          <button type="button" className="btn-secondary !py-2" onClick={list.reload}><RefreshCw size={15} /> Try again</button>
        </div>
      ) : null}

      {list.loading && !list.rows.length ? <SkeletonRows rows={6} columns={config.columns.length - 1} /> : null}
      {!list.loading && !list.error && !list.rows.length ? (
        <EmptyState icon={config.icon} title="No records found" description={list.search ? 'Try a different search.' : 'Records will appear here as activity happens.'} />
      ) : null}

      {list.rows.length ? (
        <div className={`overflow-x-auto rounded-2xl border border-[var(--border-soft)] ${list.loading ? 'opacity-60 transition-opacity' : ''}`}>
          <table className="admin-table min-w-[720px]">
            <thead><tr>{config.columns.map(([heading]) => <th key={heading} scope="col">{heading}</th>)}</tr></thead>
            <tbody>
              {list.rows.map((row, index) => (
                <motion.tr key={row.id || row._id || index} initial={reduceMotion ? false : { opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: Math.min(index, 15) * 0.025 }}>
                  {config.columns.map(([heading, render]) => <td key={heading}>{render(row)}</td>)}
                </motion.tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}

      <Pager page={list.page} pages={list.pages} total={list.total} onChange={list.setPage} disabled={list.loading} />
    </div>
  )
}

export default ActivityTable
