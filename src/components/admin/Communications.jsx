import { useCallback, useEffect, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { Archive, Bell, FileText, Megaphone, Pencil, Plus, RotateCcw, Send, Users } from 'lucide-react'
import toast from 'react-hot-toast'
import { adminAPI, announcementsAPI } from '../../services/api'
import { AdminSectionHeader, Drawer, SkeletonRows, StatusBadge, TONES } from './AdminUI'
import { apiErrorMessage, formatDate, recordId } from './adminErrors'

const blankAnnouncement = { title: '', message: '', audience: 'all', user_ids: '', template_id: '' }
const blankTemplate = { name: '', title: '', message: '', status: 'active' }

const Communications = () => {
  const reduceMotion = useReducedMotion()
  const [templates, setTemplates] = useState([])
  const [published, setPublished] = useState([])
  const [loading, setLoading] = useState(true)
  const [announcement, setAnnouncement] = useState(blankAnnouncement)
  const [publishing, setPublishing] = useState(false)
  const [editor, setEditor] = useState(null) // { id, form }
  const [savingTemplate, setSavingTemplate] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    const [templatesResult, announcementsResult] = await Promise.allSettled([
      adminAPI.getNotificationTemplates(),
      announcementsAPI.getAll(),
    ])
    if (templatesResult.status === 'fulfilled') setTemplates(templatesResult.value.data.data || [])
    else toast.error(apiErrorMessage(templatesResult.reason, 'Failed to load templates'))
    if (announcementsResult.status === 'fulfilled') setPublished(announcementsResult.value.data.data || [])
    setLoading(false)
  }, [])

  useEffect(() => { load() }, [load])

  const selectedIds = announcement.user_ids.split(',').map((id) => id.trim()).filter(Boolean)

  const publish = async (event) => {
    event.preventDefault()
    setPublishing(true)
    try {
      await adminAPI.publishAnnouncement({
        ...announcement,
        template_id: announcement.template_id || null,
        user_ids: announcement.audience === 'selected' ? selectedIds : [],
      })
      toast.success('Announcement published in-app')
      setAnnouncement(blankAnnouncement)
      load()
    } catch (error) {
      toast.error(apiErrorMessage(error, 'Failed to publish announcement'))
    } finally {
      setPublishing(false)
    }
  }

  const saveTemplate = async (event) => {
    event.preventDefault()
    setSavingTemplate(true)
    try {
      if (editor.id) await adminAPI.updateNotificationTemplate(editor.id, editor.form)
      else await adminAPI.createNotificationTemplate(editor.form)
      toast.success(editor.id ? 'Template updated' : 'Template created')
      setEditor(null)
      load()
    } catch (error) {
      toast.error(apiErrorMessage(error, 'Failed to save template'))
    } finally {
      setSavingTemplate(false)
    }
  }

  const toggleTemplate = async (template) => {
    const status = template.status === 'archived' ? 'active' : 'archived'
    try {
      await adminAPI.updateNotificationTemplate(recordId(template), { status })
      toast.success(status === 'active' ? 'Template restored' : 'Template archived')
      load()
    } catch (error) {
      toast.error(apiErrorMessage(error, 'Failed to update template'))
    }
  }

  const activeTemplates = templates.filter((item) => item.status !== 'archived')

  return (
    <div>
      <AdminSectionHeader icon={Megaphone} tone="orange" title="Announcements" description="Publish in-app messages to learners and keep reusable templates for common updates." />

      <div className="grid gap-6 xl:grid-cols-[1.15fr_1fr]">
        {/* Composer */}
        <form onSubmit={publish} className="admin-subpanel space-y-4">
          <h3 className="flex items-center gap-2 text-lg font-bold"><Send size={18} className="text-[var(--brand-orange)]" /> Compose</h3>
          <label className="block text-sm font-semibold">
            Start from a template
            <select
              className="input-field mt-1"
              value={announcement.template_id}
              onChange={(event) => {
                const template = templates.find((item) => recordId(item) === event.target.value)
                setAnnouncement({ ...announcement, template_id: event.target.value, ...(template ? { title: template.title, message: template.message } : {}) })
              }}
            >
              <option value="">Write without a template</option>
              {activeTemplates.map((item) => <option key={recordId(item)} value={recordId(item)}>{item.name}</option>)}
            </select>
          </label>
          <label className="block text-sm font-semibold">
            Title
            <input required maxLength={200} className="input-field mt-1" placeholder="What's new?" value={announcement.title} onChange={(event) => setAnnouncement({ ...announcement, title: event.target.value })} />
          </label>
          <label className="block text-sm font-semibold">
            <span className="flex justify-between"><span>Message</span><span className="font-normal text-[var(--text-muted)]">{announcement.message.length}/5000</span></span>
            <textarea required maxLength={5000} rows={5} className="input-field mt-1" placeholder="Write the message learners will see on their dashboard." value={announcement.message} onChange={(event) => setAnnouncement({ ...announcement, message: event.target.value })} />
          </label>

          <div className="text-sm font-semibold">
            <p>Audience</p>
            <div className="mt-2 grid grid-cols-2 gap-2">
              {[['all', 'All users', Users], ['selected', 'Selected users', Bell]].map(([key, label, Icon]) => (
                <button key={key} type="button" aria-pressed={announcement.audience === key} onClick={() => setAnnouncement({ ...announcement, audience: key })} className="admin-chip flex items-center justify-center gap-2 !rounded-xl !py-3">
                  <Icon size={15} /> {label}
                </button>
              ))}
            </div>
          </div>
          <AnimatePresence initial={false}>
            {announcement.audience === 'selected' ? (
              <motion.label initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} className="block overflow-hidden text-sm font-semibold">
                User IDs <span className="font-normal text-[var(--text-muted)]">({selectedIds.length} entered)</span>
                <input required className="input-field mt-1" placeholder="Comma-separated user IDs" value={announcement.user_ids} onChange={(event) => setAnnouncement({ ...announcement, user_ids: event.target.value })} />
                <span className="mt-1 block text-xs font-normal text-[var(--text-muted)]">Find IDs in User Management. Up to 500 users.</span>
              </motion.label>
            ) : null}
          </AnimatePresence>

          <button type="submit" className="btn-primary w-full !py-3.5" disabled={publishing}>
            <Send size={17} /> {publishing ? 'Publishing…' : announcement.audience === 'all' ? 'Publish to all users' : `Publish to ${selectedIds.length || 'selected'} user${selectedIds.length === 1 ? '' : 's'}`}
          </button>
        </form>

        {/* Live preview + history */}
        <div className="space-y-6">
          <div>
            <p className="mb-2 text-xs font-bold uppercase tracking-[0.16em] text-[var(--text-muted)]">Live preview · learner dashboard</p>
            <div className="admin-preview-frame">
              <div className="mb-3 flex items-center gap-3">
                <span className={`flex h-10 w-10 items-center justify-center rounded-xl ${TONES.blue}`}><Bell size={18} /></span>
                <div>
                  <p className="font-bold">Announcements</p>
                  <p className="text-xs text-[var(--text-secondary)]">Updates from the NextStep AI team.</p>
                </div>
              </div>
              <AnimatePresence mode="wait">
                <motion.div
                  key={announcement.title || 'empty'}
                  initial={reduceMotion ? false : { opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.2 }}
                  className="rounded-2xl bg-[var(--surface-elevated)] p-4 shadow-sm"
                >
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <h4 className={`font-bold ${announcement.title ? '' : 'text-[var(--text-muted)]'}`}>{announcement.title || 'Your title appears here'}</h4>
                    <time className="text-xs text-[var(--text-muted)]">{new Date().toLocaleDateString()}</time>
                  </div>
                  <p className={`mt-2 whitespace-pre-wrap text-sm ${announcement.message ? 'text-[var(--text-secondary)]' : 'text-[var(--text-muted)]'}`}>{announcement.message || 'Start typing a message to see how it will look.'}</p>
                </motion.div>
              </AnimatePresence>
            </div>
          </div>

          <div className="admin-subpanel">
            <h3 className="mb-1 font-bold">Live announcements</h3>
            <p className="mb-3 text-xs text-[var(--text-muted)]">Published announcements visible to your account (all-user announcements included).</p>
            {loading ? <SkeletonRows rows={2} columns={2} /> : published.length ? (
              <ul className="max-h-64 space-y-2 overflow-y-auto pr-1">
                {published.map((item, index) => (
                  <motion.li key={recordId(item) || index} initial={reduceMotion ? false : { opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: index * 0.04 }} className="rounded-xl bg-[var(--surface-elevated)] p-3">
                    <div className="flex items-center justify-between gap-2">
                      <p className="truncate text-sm font-bold">{item.title}</p>
                      <span className="shrink-0 text-xs text-[var(--text-muted)]">{formatDate(item.published_at)}</span>
                    </div>
                    <p className="mt-1 line-clamp-2 text-xs text-[var(--text-secondary)]">{item.message}</p>
                  </motion.li>
                ))}
              </ul>
            ) : <p className="text-sm text-[var(--text-muted)]">Nothing published yet.</p>}
          </div>
        </div>
      </div>

      {/* Templates */}
      <div className="mt-8">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="flex items-center gap-2 text-lg font-bold"><FileText size={18} className="text-[var(--brand-blue)]" /> Notification templates</h3>
            <p className="text-sm text-[var(--text-secondary)]">Reusable titles and messages for frequent announcements.</p>
          </div>
          <button type="button" className="btn-secondary !py-2.5" onClick={() => setEditor({ id: null, form: blankTemplate })}><Plus size={16} /> New template</button>
        </div>
        {loading ? <SkeletonRows rows={3} columns={3} /> : templates.length ? (
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {templates.map((template, index) => (
              <motion.article key={recordId(template)} initial={reduceMotion ? false : { opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * 0.04 }} className="admin-record">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate font-bold">{template.name}</p>
                    <p className="truncate text-sm text-[var(--text-secondary)]">{template.title}</p>
                  </div>
                  <StatusBadge status={template.status || 'active'} />
                </div>
                <p className="mt-2 line-clamp-2 text-xs text-[var(--text-muted)]">{template.message}</p>
                <div className="mt-3 flex gap-1 border-t border-[var(--border-soft)] pt-2">
                  <button type="button" className="admin-icon-btn" aria-label={`Edit ${template.name}`} title="Edit" onClick={() => setEditor({ id: recordId(template), form: { name: template.name || '', title: template.title || '', message: template.message || '', status: template.status || 'active' } })}><Pencil size={15} /></button>
                  <button type="button" className="admin-icon-btn" aria-label={`${template.status === 'archived' ? 'Restore' : 'Archive'} ${template.name}`} title={template.status === 'archived' ? 'Restore' : 'Archive'} onClick={() => toggleTemplate(template)}>
                    {template.status === 'archived' ? <RotateCcw size={15} /> : <Archive size={15} />}
                  </button>
                  {template.status !== 'archived' ? (
                    <button type="button" className="ml-auto text-xs font-bold text-[var(--brand-blue)] hover:underline" onClick={() => {
                      setAnnouncement((current) => ({ ...current, template_id: recordId(template), title: template.title, message: template.message }))
                      window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' })
                    }}>Use template</button>
                  ) : null}
                </div>
              </motion.article>
            ))}
          </div>
        ) : (
          <div className="admin-subpanel py-10 text-center text-sm text-[var(--text-muted)]">No templates yet. Create one to speed up future announcements.</div>
        )}
      </div>

      <Drawer
        open={Boolean(editor)}
        width="max-w-lg"
        title={editor?.id ? 'Edit template' : 'New template'}
        onClose={() => { if (!savingTemplate) setEditor(null) }}
        footer={(
          <>
            <button type="button" className="btn-secondary !py-3" onClick={() => setEditor(null)} disabled={savingTemplate}>Cancel</button>
            <button type="submit" form="template-editor" className="btn-primary !py-3" disabled={savingTemplate}>{savingTemplate ? 'Saving…' : 'Save template'}</button>
          </>
        )}
      >
        {editor ? (
          <form id="template-editor" onSubmit={saveTemplate} className="space-y-4">
            {[['name', 'Template name', 120], ['title', 'Default title', 200]].map(([key, label, max]) => (
              <label key={key} className="block text-sm font-semibold">{label}
                <input required maxLength={max} className="input-field mt-1" value={editor.form[key]} onChange={(event) => setEditor({ ...editor, form: { ...editor.form, [key]: event.target.value } })} />
              </label>
            ))}
            <label className="block text-sm font-semibold">Default message
              <textarea required maxLength={5000} rows={7} className="input-field mt-1" value={editor.form.message} onChange={(event) => setEditor({ ...editor, form: { ...editor.form, message: event.target.value } })} />
            </label>
            <label className="block text-sm font-semibold">Status
              <select className="input-field mt-1" value={editor.form.status} onChange={(event) => setEditor({ ...editor, form: { ...editor.form, status: event.target.value } })}>
                <option value="active">Active</option>
                <option value="archived">Archived</option>
              </select>
            </label>
          </form>
        ) : null}
      </Drawer>
    </div>
  )
}

export default Communications
