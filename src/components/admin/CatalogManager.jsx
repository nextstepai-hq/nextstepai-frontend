import { useEffect, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import {
  Archive, ArrowDown, ArrowUp, Briefcase, Eye, EyeOff, Pencil, Plus, RefreshCw, RotateCcw,
  Route, Search, Sparkles, Trash2,
} from 'lucide-react'
import toast from 'react-hot-toast'
import { adminAPI } from '../../services/api'
import { EmptyState } from '../AppShell'
import { AdminSectionHeader, ConfirmDialog, Drawer, listItem, Pager, SkeletonCards, StatusBadge, TagInput } from './AdminUI'
import usePagedList from './usePagedList'
import { apiErrorMessage, formatDate, recordId } from './adminErrors'

const LEVELS = [
  ['', 'Not specified'],
  ['entry', 'Entry'],
  ['beginner', 'Beginner'],
  ['intermediate', 'Intermediate'],
  ['senior', 'Senior'],
  ['executive', 'Executive'],
]

const STATUS_FILTERS = [
  ['all', 'All'],
  ['published', 'Published'],
  ['draft', 'Drafts'],
  ['archived', 'Archived'],
]

const emptyStage = () => ({ title: '', description: '', skill_names: [], course_ids: [], prerequisite_stage_ids: [] })

/* Per-kind wiring: API calls, defaults, payload shaping and card details. */
const KINDS = {
  'career-roles': {
    label: 'Career role',
    plural: 'career roles',
    icon: Briefcase,
    tone: 'blue',
    description: 'Define the roles learners can target, with the skills each one needs.',
    list: adminAPI.getCareerRoles,
    create: adminAPI.createCareerRole,
    update: adminAPI.updateCareerRole,
    archive: adminAPI.archiveCareerRole,
    titleOf: (item) => item.title,
    empty: () => ({ title: '', category: '', experience_level: 'entry', description: '', required_skills: [], recommended_skills: [], learning_resources: [], status: 'draft' }),
    fromRecord: (item) => ({
      title: item.title || '',
      category: item.category || '',
      experience_level: item.experience_level || '',
      description: item.description || '',
      required_skills: Array.isArray(item.required_skills) ? item.required_skills : [],
      recommended_skills: Array.isArray(item.recommended_skills) ? item.recommended_skills : [],
      learning_resources: Array.isArray(item.learning_resources) ? item.learning_resources.map((resource) => ({ title: resource?.title || '', url: resource?.url || '' })) : [],
      status: item.status || 'draft',
    }),
    toPayload: (form) => ({
      ...form,
      experience_level: form.experience_level || null,
      learning_resources: form.learning_resources.filter((resource) => resource.title.trim() || resource.url.trim()),
    }),
    meta: (item) => [
      item.category,
      item.experience_level ? `${item.experience_level} level` : null,
      `${item.required_skills?.length || 0} required skills`,
    ],
  },
  skills: {
    label: 'Skill',
    plural: 'skills',
    icon: Sparkles,
    tone: 'green',
    description: 'Maintain the skill catalog and link skills to the career roles that use them.',
    list: adminAPI.getSkills,
    create: adminAPI.createSkill,
    update: adminAPI.updateSkill,
    archive: adminAPI.archiveSkill,
    titleOf: (item) => item.name,
    empty: () => ({ name: '', category: '', description: '', proficiency_levels: ['Beginner', 'Intermediate', 'Advanced'], career_role_ids: [], status: 'draft' }),
    fromRecord: (item) => ({
      name: item.name || '',
      category: item.category || '',
      description: item.description || '',
      proficiency_levels: Array.isArray(item.proficiency_levels) ? item.proficiency_levels : [],
      career_role_ids: Array.isArray(item.career_role_ids) ? item.career_role_ids : [],
      status: item.status || 'draft',
    }),
    toPayload: (form) => form,
    meta: (item) => [
      item.category,
      `${item.proficiency_levels?.length || 0} levels`,
      `${item.career_role_ids?.length || 0} linked roles`,
    ],
  },
  'roadmap-templates': {
    label: 'Roadmap template',
    plural: 'roadmap templates',
    icon: Route,
    tone: 'orange',
    description: 'Curate step-by-step learning paths that learners can browse.',
    list: adminAPI.getRoadmapTemplates,
    create: adminAPI.createRoadmapTemplate,
    update: adminAPI.updateRoadmapTemplate,
    archive: adminAPI.archiveRoadmapTemplate,
    titleOf: (item) => item.title,
    empty: () => ({ title: '', target_role: '', experience_level: 'entry', description: '', stages: [emptyStage()], status: 'draft' }),
    fromRecord: (item) => ({
      title: item.title || '',
      target_role: item.target_role || '',
      experience_level: item.experience_level || '',
      description: item.description || '',
      // Keep any extra stage keys (e.g. ids) so prerequisites stay intact.
      stages: Array.isArray(item.stages) && item.stages.length
        ? item.stages.map((stage) => ({
            ...stage,
            title: stage?.title || '',
            description: stage?.description || '',
            skill_names: Array.isArray(stage?.skill_names) ? stage.skill_names : [],
            course_ids: Array.isArray(stage?.course_ids) ? stage.course_ids : [],
            prerequisite_stage_ids: Array.isArray(stage?.prerequisite_stage_ids) ? stage.prerequisite_stage_ids : [],
          }))
        : [emptyStage()],
      status: item.status || 'draft',
    }),
    toPayload: (form) => ({ ...form, experience_level: form.experience_level || null }),
    meta: (item) => [
      item.target_role,
      item.experience_level ? `${item.experience_level} level` : null,
      `${item.stages?.length || 0} stages`,
    ],
  },
}

/* ------------------------------------------------------------------ */

const Field = ({ label, children, hint, className = '' }) => (
  <label className={`block text-sm font-semibold ${className}`.trim()}>
    {label}
    <div className="mt-1">{children}</div>
    {hint ? <p className="mt-1 text-xs font-normal text-[var(--text-muted)]">{hint}</p> : null}
  </label>
)

const StatusSelect = ({ value, onChange }) => (
  <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label="Publication status">
    {[['draft', 'Draft'], ['published', 'Published'], ['archived', 'Archived']].map(([key, label]) => (
      <button
        key={key}
        type="button"
        role="radio"
        aria-checked={value === key}
        onClick={() => onChange(key)}
        className="admin-chip !rounded-xl !py-2.5"
        aria-pressed={value === key}
      >
        {label}
      </button>
    ))}
  </div>
)

/** Multi-select rendered as toggle chips. */
const ChipPicker = ({ label, options, value, onChange, loading, emptyText }) => (
  <div className="text-sm font-semibold">
    <p>{label}</p>
    <div className="mt-2 flex max-h-44 flex-wrap gap-2 overflow-y-auto rounded-2xl border border-[var(--border-soft)] p-3">
      {loading ? <p className="text-xs font-normal text-[var(--text-muted)]">Loading…</p> : null}
      {!loading && !options.length ? <p className="text-xs font-normal text-[var(--text-muted)]">{emptyText}</p> : null}
      {options.map((option) => {
        const selected = value.includes(option.id)
        return (
          <button
            key={option.id}
            type="button"
            aria-pressed={selected}
            onClick={() => onChange(selected ? value.filter((id) => id !== option.id) : [...value, option.id])}
            className="admin-chip"
          >
            {option.label}
          </button>
        )
      })}
    </div>
  </div>
)

/* ------------------------------------------------------------------ */

const RoleFields = ({ form, set }) => (
  <>
    <TagInput label="Required skills" value={form.required_skills} onChange={(value) => set({ required_skills: value })} hint="Skills a learner must have for this role." />
    <TagInput label="Recommended skills" value={form.recommended_skills} onChange={(value) => set({ recommended_skills: value })} hint="Nice-to-have skills that strengthen a profile." />
    <div className="text-sm font-semibold">
      <div className="flex items-center justify-between">
        <p>Learning resources</p>
        <button type="button" className="text-xs font-bold text-[var(--brand-blue)]" onClick={() => set({ learning_resources: [...form.learning_resources, { title: '', url: '' }] })}>
          <Plus size={13} className="inline" /> Add resource
        </button>
      </div>
      <div className="mt-2 space-y-2">
        <AnimatePresence initial={false}>
          {form.learning_resources.map((resource, index) => (
            <motion.div key={index} layout initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} className="flex gap-2">
              <input required aria-label={`Resource ${index + 1} title`} className="input-field !py-2.5" placeholder="Title" value={resource.title} onChange={(event) => set({ learning_resources: form.learning_resources.map((item, i) => (i === index ? { ...item, title: event.target.value } : item)) })} />
              <input required type="url" aria-label={`Resource ${index + 1} URL`} className="input-field !py-2.5" placeholder="https://" value={resource.url} onChange={(event) => set({ learning_resources: form.learning_resources.map((item, i) => (i === index ? { ...item, url: event.target.value } : item)) })} />
              <button type="button" className="admin-icon-btn admin-icon-btn--danger shrink-0 self-center" aria-label={`Remove resource ${index + 1}`} onClick={() => set({ learning_resources: form.learning_resources.filter((_, i) => i !== index) })}>
                <Trash2 size={15} />
              </button>
            </motion.div>
          ))}
        </AnimatePresence>
        {!form.learning_resources.length ? <p className="text-xs font-normal text-[var(--text-muted)]">No resources yet.</p> : null}
      </div>
    </div>
  </>
)

const SkillFields = ({ form, set, roleOptions, optionsLoading }) => (
  <>
    <TagInput label="Proficiency levels" value={form.proficiency_levels} onChange={(value) => set({ proficiency_levels: value })} max={10} hint="Up to 10 levels, in order." />
    <ChipPicker
      label="Linked career roles"
      options={roleOptions}
      value={form.career_role_ids}
      onChange={(value) => set({ career_role_ids: value })}
      loading={optionsLoading}
      emptyText="Create career roles first to link them here."
    />
  </>
)

const TemplateFields = ({ form, set, courseOptions, optionsLoading }) => {
  const updateStage = (index, patch) => set({ stages: form.stages.map((stage, i) => (i === index ? { ...stage, ...patch } : stage)) })
  const moveStage = (index, delta) => {
    const next = [...form.stages]
    const [stage] = next.splice(index, 1)
    next.splice(index + delta, 0, stage)
    set({ stages: next })
  }

  return (
    <div className="text-sm font-semibold">
      <div className="flex items-center justify-between">
        <p>Stages <span className="font-normal text-[var(--text-muted)]">({form.stages.length})</span></p>
        <button type="button" className="text-xs font-bold text-[var(--brand-blue)]" onClick={() => set({ stages: [...form.stages, emptyStage()] })}>
          <Plus size={13} className="inline" /> Add stage
        </button>
      </div>
      <ol className="relative mt-3 space-y-4 border-l-2 border-dashed border-[var(--border-strong)] pl-6">
        <AnimatePresence initial={false}>
          {form.stages.map((stage, index) => (
            <motion.li key={index} layout initial={{ opacity: 0, x: 12 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -12 }} className="relative">
              <span className="absolute -left-[2.15rem] top-3 flex h-7 w-7 items-center justify-center rounded-full bg-[var(--brand-orange)] text-xs font-extrabold text-white shadow">{index + 1}</span>
              <div className="admin-subpanel space-y-3 !p-4">
                <div className="flex items-center gap-2">
                  <input required aria-label={`Stage ${index + 1} title`} className="input-field !py-2.5" placeholder="Stage title" value={stage.title} onChange={(event) => updateStage(index, { title: event.target.value })} />
                  <button type="button" className="admin-icon-btn" aria-label="Move stage up" disabled={index === 0} onClick={() => moveStage(index, -1)}><ArrowUp size={15} /></button>
                  <button type="button" className="admin-icon-btn" aria-label="Move stage down" disabled={index === form.stages.length - 1} onClick={() => moveStage(index, 1)}><ArrowDown size={15} /></button>
                  <button type="button" className="admin-icon-btn admin-icon-btn--danger" aria-label={`Remove stage ${index + 1}`} disabled={form.stages.length === 1} onClick={() => set({ stages: form.stages.filter((_, i) => i !== index) })}><Trash2 size={15} /></button>
                </div>
                <textarea aria-label={`Stage ${index + 1} description`} rows={2} className="input-field !py-2.5 text-sm font-normal" placeholder="What does the learner achieve in this stage?" value={stage.description} onChange={(event) => updateStage(index, { description: event.target.value })} />
                <TagInput label="Skills covered" value={stage.skill_names} onChange={(value) => updateStage(index, { skill_names: value })} max={50} />
                <ChipPicker
                  label="Linked courses"
                  options={courseOptions}
                  value={stage.course_ids}
                  onChange={(value) => updateStage(index, { course_ids: value })}
                  loading={optionsLoading}
                  emptyText="No courses available to link yet."
                />
              </div>
            </motion.li>
          ))}
        </AnimatePresence>
      </ol>
    </div>
  )
}

/* ------------------------------------------------------------------ */

const CatalogManager = ({ kind }) => {
  const config = KINDS[kind]
  const reduceMotion = useReducedMotion()
  const [status, setStatus] = useState('all')
  const list = usePagedList(config.list, { label: config.plural, extraParams: { status } })
  const [editing, setEditing] = useState(null) // { id, form }
  const [saving, setSaving] = useState(false)
  const [confirm, setConfirm] = useState(null)
  const [busyId, setBusyId] = useState(null)
  const [roleOptions, setRoleOptions] = useState([])
  const [courseOptions, setCourseOptions] = useState([])
  const [optionsLoading, setOptionsLoading] = useState(false)

  const isOpen = Boolean(editing)

  // Lazy-load the pickers' option lists when the editor opens.
  useEffect(() => {
    if (!isOpen || kind === 'career-roles') return
    let cancelled = false
    setOptionsLoading(true)
    const request = kind === 'skills'
      ? adminAPI.getCareerRoles({ per_page: 100, status: 'all' }).then(({ data }) => (data.data || [])
        .filter((role) => role.status !== 'archived')
        .map((role) => ({ id: recordId(role), label: role.title })))
      : adminAPI.getCourses({ per_page: 100 }).then(({ data }) => (data.data || []).map((course) => ({ id: recordId(course), label: course.title })))
    request
      .then((options) => { if (!cancelled) (kind === 'skills' ? setRoleOptions : setCourseOptions)(options) })
      .catch(() => { if (!cancelled) toast.error('Could not load linkable items') })
      .finally(() => { if (!cancelled) setOptionsLoading(false) })
    return () => { cancelled = true }
  }, [isOpen, kind])

  const setForm = (patch) => setEditing((current) => ({ ...current, form: { ...current.form, ...patch } }))

  const save = async (event) => {
    event.preventDefault()
    setSaving(true)
    try {
      const payload = config.toPayload(editing.form)
      if (editing.id) await config.update(editing.id, payload)
      else await config.create(payload)
      toast.success(`${config.label} ${editing.id ? 'updated' : 'created'}`)
      setEditing(null)
      list.reload()
    } catch (error) {
      toast.error(apiErrorMessage(error, `Failed to save ${config.label.toLowerCase()}`))
    } finally {
      setSaving(false)
    }
  }

  const setStatusFor = async (item, nextStatus, message) => {
    const id = recordId(item)
    setBusyId(id)
    try {
      await config.update(id, { status: nextStatus })
      toast.success(message)
      list.reload()
    } catch (error) {
      toast.error(apiErrorMessage(error, 'Failed to update status'))
    } finally {
      setBusyId(null)
    }
  }

  const archive = async () => {
    const item = confirm.item
    setBusyId(recordId(item))
    try {
      await config.archive(recordId(item))
      toast.success(`${config.label} archived`)
      setConfirm(null)
      list.reload()
    } catch (error) {
      toast.error(apiErrorMessage(error, `Failed to archive ${config.label.toLowerCase()}`))
    } finally {
      setBusyId(null)
    }
  }

  const titleKey = kind === 'skills' ? 'name' : 'title'
  const form = editing?.form

  return (
    <div>
      <AdminSectionHeader
        icon={config.icon}
        tone={config.tone}
        title={`${config.label}s`}
        description={config.description}
        actions={(
          <button type="button" className="btn-primary !py-3" onClick={() => setEditing({ id: null, form: config.empty() })}>
            <Plus size={17} /> New {config.label.toLowerCase()}
          </button>
        )}
      />

      <div className="mb-5 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div className="relative w-full md:max-w-sm">
          <Search size={16} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" />
          <input type="search" aria-label={`Search ${config.plural}`} className="input-field !pl-11" placeholder={`Search ${config.plural}`} value={list.search} onChange={(event) => list.setSearch(event.target.value)} />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {STATUS_FILTERS.map(([key, label]) => (
            <button key={key} type="button" className="admin-chip" aria-pressed={status === key} onClick={() => setStatus(key)}>{label}</button>
          ))}
          <button type="button" className="admin-icon-btn" aria-label="Refresh" onClick={list.reload}><RefreshCw size={16} className={list.loading ? 'animate-spin' : ''} /></button>
        </div>
      </div>

      {list.error ? (
        <div role="alert" className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-red-500/30 bg-red-500/5 p-4 text-sm font-semibold">
          <span>{list.error}</span>
          <button type="button" className="btn-secondary !py-2" onClick={list.reload}><RefreshCw size={15} /> Try again</button>
        </div>
      ) : null}

      {list.loading && !list.rows.length ? <SkeletonCards /> : null}

      {!list.loading && !list.error && !list.rows.length ? (
        <EmptyState
          icon={config.icon}
          title={list.search || status !== 'all' ? `No matching ${config.plural}` : `No ${config.plural} yet`}
          description={list.search || status !== 'all' ? 'Try a different search or status filter.' : `Create your first ${config.label.toLowerCase()} to get started.`}
          action={!list.search && status === 'all' ? (
            <button type="button" className="btn-primary" onClick={() => setEditing({ id: null, form: config.empty() })}><Plus size={16} /> New {config.label.toLowerCase()}</button>
          ) : null}
        />
      ) : null}

      {list.rows.length ? (
        <motion.div layout className={`grid gap-4 sm:grid-cols-2 xl:grid-cols-3 ${list.loading ? 'opacity-60 transition-opacity' : ''}`}>
          <AnimatePresence mode="popLayout">
            {list.rows.map((item, index) => {
              const id = recordId(item)
              const archived = item.status === 'archived'
              const published = item.status === 'published'
              return (
                <motion.article
                  key={id}
                  layout={!reduceMotion}
                  custom={index}
                  variants={listItem}
                  initial={reduceMotion ? false : 'hidden'}
                  animate="visible"
                  exit={{ opacity: 0, scale: 0.95 }}
                  className="admin-record"
                >
                  <div className="flex items-start justify-between gap-2">
                    <StatusBadge status={item.status || 'draft'} />
                    <div className="flex gap-1">
                      {!archived ? (
                        <button type="button" className="admin-icon-btn" disabled={busyId === id} aria-label={published ? `Move ${config.titleOf(item)} to draft` : `Publish ${config.titleOf(item)}`} title={published ? 'Move to draft' : 'Publish'} onClick={() => setStatusFor(item, published ? 'draft' : 'published', published ? 'Moved to draft' : 'Published')}>
                          {published ? <EyeOff size={16} /> : <Eye size={16} />}
                        </button>
                      ) : (
                        <button type="button" className="admin-icon-btn" disabled={busyId === id} aria-label={`Restore ${config.titleOf(item)}`} title="Restore as draft" onClick={() => setStatusFor(item, 'draft', 'Restored as draft')}>
                          <RotateCcw size={16} />
                        </button>
                      )}
                      <button type="button" className="admin-icon-btn" aria-label={`Edit ${config.titleOf(item)}`} title="Edit" onClick={() => setEditing({ id, form: config.fromRecord(item) })}>
                        <Pencil size={16} />
                      </button>
                      {!archived ? (
                        <button type="button" className="admin-icon-btn admin-icon-btn--danger" disabled={busyId === id} aria-label={`Archive ${config.titleOf(item)}`} title="Archive" onClick={() => setConfirm({ item, title: `Archive this ${config.label.toLowerCase()}?`, message: `"${config.titleOf(item)}" will be hidden from learners. You can restore it later.`, confirmLabel: 'Archive', tone: 'danger' })}>
                          <Archive size={16} />
                        </button>
                      ) : null}
                    </div>
                  </div>
                  <h3 className="mt-3 line-clamp-1 text-lg font-bold">{config.titleOf(item) || 'Untitled'}</h3>
                  <p className="mt-1 line-clamp-2 min-h-[2.5rem] text-sm leading-5 text-[var(--text-secondary)]">{item.description || 'No description yet.'}</p>
                  <div className="mt-4 flex flex-wrap gap-1.5">
                    {config.meta(item).filter(Boolean).map((text) => (
                      <span key={text} className="rounded-full bg-[var(--surface-strong)] px-2.5 py-1 text-xs font-semibold capitalize text-[var(--text-secondary)]">{text}</span>
                    ))}
                  </div>
                  {item.updated_at ? <p className="mt-auto pt-4 text-xs text-[var(--text-muted)]">Updated {formatDate(item.updated_at)}</p> : null}
                </motion.article>
              )
            })}
          </AnimatePresence>
        </motion.div>
      ) : null}

      <Pager page={list.page} pages={list.pages} total={list.total} onChange={list.setPage} disabled={list.loading} />

      <Drawer
        open={isOpen}
        title={editing?.id ? `Edit ${config.label.toLowerCase()}` : `New ${config.label.toLowerCase()}`}
        subtitle={form?.[titleKey] || 'Fill in the details below'}
        onClose={() => { if (!saving) setEditing(null) }}
        footer={(
          <>
            <button type="button" className="btn-secondary !py-3" onClick={() => setEditing(null)} disabled={saving}>Cancel</button>
            <button type="submit" form="catalog-editor" className="btn-primary !py-3" disabled={saving}>
              {saving ? 'Saving…' : editing?.id ? 'Save changes' : `Create ${config.label.toLowerCase()}`}
            </button>
          </>
        )}
      >
        {form ? (
          <form id="catalog-editor" onSubmit={save} className="space-y-5">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label={kind === 'skills' ? 'Skill name' : 'Title'} className="sm:col-span-2">
                <input required maxLength={kind === 'skills' ? 120 : 200} className="input-field" value={form[titleKey]} onChange={(event) => setForm({ [titleKey]: event.target.value })} />
              </Field>
              {kind === 'roadmap-templates' ? (
                <Field label="Target role">
                  <input required maxLength={200} className="input-field" placeholder="e.g. Frontend Developer" value={form.target_role} onChange={(event) => setForm({ target_role: event.target.value })} />
                </Field>
              ) : (
                <Field label="Category">
                  <input maxLength={120} className="input-field" placeholder="e.g. Engineering" value={form.category} onChange={(event) => setForm({ category: event.target.value })} />
                </Field>
              )}
              {kind !== 'skills' ? (
                <Field label="Experience level">
                  <select className="input-field" value={form.experience_level} onChange={(event) => setForm({ experience_level: event.target.value })}>
                    {LEVELS.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                  </select>
                </Field>
              ) : null}
              <Field label="Description" className="sm:col-span-2">
                <textarea rows={3} maxLength={kind === 'skills' ? 5000 : 10000} className="input-field" value={form.description} onChange={(event) => setForm({ description: event.target.value })} />
              </Field>
            </div>

            {kind === 'career-roles' ? <RoleFields form={form} set={setForm} /> : null}
            {kind === 'skills' ? <SkillFields form={form} set={setForm} roleOptions={roleOptions} optionsLoading={optionsLoading} /> : null}
            {kind === 'roadmap-templates' ? <TemplateFields form={form} set={setForm} courseOptions={courseOptions} optionsLoading={optionsLoading} /> : null}

            <div className="text-sm font-semibold">
              <p className="mb-2">Status</p>
              <StatusSelect value={form.status} onChange={(value) => setForm({ status: value })} />
              <p className="mt-2 text-xs font-normal text-[var(--text-muted)]">
                {kind === 'roadmap-templates' ? 'Only published templates are listed for learners.' : 'Drafts stay private to the admin team.'}
              </p>
            </div>
          </form>
        ) : null}
      </Drawer>

      <ConfirmDialog request={confirm} busy={Boolean(busyId)} onCancel={() => setConfirm(null)} onConfirm={archive} />
    </div>
  )
}

export const CATALOG_KINDS = Object.keys(KINDS)
export default CatalogManager
