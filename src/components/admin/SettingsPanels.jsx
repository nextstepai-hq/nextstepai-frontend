import { useCallback, useEffect, useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { AlertTriangle, Globe, LifeBuoy, Link2, RefreshCw, Save, Settings, Share2 } from 'lucide-react'
import toast from 'react-hot-toast'
import { adminAPI } from '../../services/api'
import { AdminSectionHeader, SkeletonRows, TONES } from './AdminUI'
import { apiErrorMessage } from './adminErrors'

const SOCIAL_FIELDS = [
  ['social_youtube_url', 'YouTube'],
  ['social_instagram_url', 'Instagram'],
  ['social_tiktok_url', 'TikTok'],
  ['social_linkedin_url', 'LinkedIn'],
  ['social_facebook_url', 'Facebook'],
]
const CUSTOM_FIELDS = [
  ['social_link_1_label', 'social_link_1_url'],
  ['social_link_2_label', 'social_link_2_url'],
]
const SOCIAL_KEYS = [...SOCIAL_FIELDS.map(([key]) => key), ...CUSTOM_FIELDS.flat()]
const PLATFORM_KEYS = ['site_name', 'support_email', 'support_url', 'maintenance_notice']

/** Loads all allowlisted settings; saves only the keys this panel owns. */
const useSettings = (keys) => {
  const [values, setValues] = useState({})
  const [saved, setSaved] = useState({})
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const { data } = await adminAPI.getSettings()
      const map = Object.fromEntries((data.data || []).map((item) => [item.key, item.value || '']))
      setValues(map)
      setSaved(map)
    } catch (err) {
      const message = apiErrorMessage(err, 'Failed to load settings')
      setError(message)
      toast.error(message)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { load() }, [load])

  const dirty = keys.some((key) => (values[key] || '') !== (saved[key] || ''))

  const save = async (successMessage) => {
    setSaving(true)
    try {
      await adminAPI.updateSettings(Object.fromEntries(keys.map((key) => [key, values[key] || ''])))
      toast.success(successMessage)
      setSaved((current) => ({ ...current, ...Object.fromEntries(keys.map((key) => [key, values[key] || ''])) }))
    } catch (err) {
      toast.error(apiErrorMessage(err, 'Failed to save settings'))
    } finally {
      setSaving(false)
    }
  }

  const set = (key, value) => setValues((current) => ({ ...current, [key]: value }))
  const reset = () => setValues(saved)

  return { values, set, loading, saving, error, dirty, save, reset, reload: load }
}

const SaveBar = ({ dirty, saving, onReset, label }) => (
  <AnimatePresence>
    {dirty ? (
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: 20 }}
        className="sticky bottom-4 z-10 mt-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--border-strong)] bg-[var(--surface-elevated)] p-3 pl-5 shadow-xl"
        role="status"
      >
        <span className="flex items-center gap-2 text-sm font-semibold"><span className="h-2 w-2 rounded-full bg-[var(--brand-orange)]" /> You have unsaved changes</span>
        <div className="flex gap-2">
          <button type="button" className="btn-secondary !py-2.5" onClick={onReset} disabled={saving}>Discard</button>
          <button type="submit" className="btn-primary !py-2.5" disabled={saving}><Save size={16} /> {saving ? 'Saving…' : label}</button>
        </div>
      </motion.div>
    ) : null}
  </AnimatePresence>
)

const ErrorBox = ({ message, onRetry }) => (
  <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-red-500/30 bg-red-500/5 p-4 text-sm font-semibold">
    <span>{message}</span>
    <button type="button" className="btn-secondary !py-2" onClick={onRetry}><RefreshCw size={15} /> Try again</button>
  </div>
)

/* ------------------------------------------------------------------ */

export const PlatformSettings = () => {
  const settings = useSettings(PLATFORM_KEYS)
  const { values, set } = settings

  return (
    <form onSubmit={(event) => { event.preventDefault(); settings.save('Platform settings saved') }}>
      <AdminSectionHeader icon={Settings} tone="blue" title="Platform settings" description="Brand name, support contacts and the site-wide maintenance notice." />
      {settings.error ? <ErrorBox message={settings.error} onRetry={settings.reload} /> : null}
      {settings.loading ? <SkeletonRows rows={3} columns={2} /> : (
        <div className="grid gap-5 lg:grid-cols-2">
          <section className="admin-subpanel space-y-4">
            <h3 className="flex items-center gap-2 font-bold"><Globe size={17} className="text-[var(--brand-blue)]" /> Identity</h3>
            <label className="block text-sm font-semibold">Site name
              <input maxLength={120} className="input-field mt-1" value={values.site_name || ''} onChange={(event) => set('site_name', event.target.value)} />
            </label>
          </section>
          <section className="admin-subpanel space-y-4">
            <h3 className="flex items-center gap-2 font-bold"><LifeBuoy size={17} className="text-[var(--brand-green)]" /> Support</h3>
            <label className="block text-sm font-semibold">Support email
              <input type="email" maxLength={255} className="input-field mt-1" placeholder="support@example.com" value={values.support_email || ''} onChange={(event) => set('support_email', event.target.value)} />
            </label>
            <label className="block text-sm font-semibold">Support URL
              <input type="url" maxLength={2048} className="input-field mt-1" placeholder="https://" value={values.support_url || ''} onChange={(event) => set('support_url', event.target.value)} />
            </label>
          </section>
          <section className="admin-subpanel space-y-3 lg:col-span-2">
            <h3 className="flex items-center gap-2 font-bold"><AlertTriangle size={17} className="text-[var(--brand-orange)]" /> Maintenance notice</h3>
            <textarea rows={3} maxLength={1000} className="input-field" placeholder="Leave empty when there is no maintenance planned." value={values.maintenance_notice || ''} onChange={(event) => set('maintenance_notice', event.target.value)} />
            <AnimatePresence>
              {values.maintenance_notice?.trim() ? (
                <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} className="overflow-hidden">
                  <p className="mb-1 text-xs font-bold uppercase tracking-[0.14em] text-[var(--text-muted)]">Preview</p>
                  <div className={`flex items-start gap-2 rounded-xl p-3 text-sm font-semibold ${TONES.orange}`}>
                    <AlertTriangle size={16} className="mt-0.5 shrink-0" />
                    <span className="text-[var(--text-primary)]">{values.maintenance_notice}</span>
                  </div>
                </motion.div>
              ) : null}
            </AnimatePresence>
          </section>
        </div>
      )}
      <SaveBar dirty={settings.dirty} saving={settings.saving} onReset={settings.reset} label="Save settings" />
    </form>
  )
}

/* ------------------------------------------------------------------ */

export const SocialLinksSettings = () => {
  const settings = useSettings(SOCIAL_KEYS)
  const { values, set } = settings

  const liveLinks = useMemo(() => [
    ...SOCIAL_FIELDS.filter(([key]) => values[key]?.trim()).map(([, label]) => label),
    ...CUSTOM_FIELDS.filter(([, urlKey]) => values[urlKey]?.trim()).map(([labelKey]) => values[labelKey]?.trim() || 'Custom link'),
  ], [values])

  return (
    <form onSubmit={(event) => { event.preventDefault(); settings.save('Footer social links saved') }}>
      <AdminSectionHeader icon={Share2} tone="lilac" title="Footer social links" description="Only links with a saved URL appear in the site footer." />
      {settings.error ? <ErrorBox message={settings.error} onRetry={settings.reload} /> : null}
      {settings.loading ? <SkeletonRows rows={4} columns={2} /> : (
        <div className="grid gap-5 lg:grid-cols-[1.4fr_1fr]">
          <div className="space-y-5">
            <section className="admin-subpanel grid gap-4 sm:grid-cols-2">
              {SOCIAL_FIELDS.map(([key, label]) => (
                <label key={key} className="block text-sm font-semibold">{label}
                  <input type="url" maxLength={2048} className="input-field mt-1" placeholder={`https://${label.toLowerCase()}.com/your-profile`} value={values[key] || ''} onChange={(event) => set(key, event.target.value)} />
                </label>
              ))}
            </section>
            <section className="admin-subpanel">
              <h3 className="font-bold">Additional custom links</h3>
              <p className="mb-4 text-sm text-[var(--text-secondary)]">Optional: add up to two other social profiles.</p>
              <div className="grid gap-4">
                {CUSTOM_FIELDS.map(([labelKey, urlKey], index) => (
                  <div key={labelKey} className="grid gap-3 sm:grid-cols-[1fr_2fr]">
                    <label className="block text-sm font-semibold">Link {index + 1} name
                      <input maxLength={40} className="input-field mt-1" placeholder="e.g. X" value={values[labelKey] || ''} onChange={(event) => set(labelKey, event.target.value)} />
                    </label>
                    <label className="block text-sm font-semibold">Link {index + 1} URL
                      <input type="url" maxLength={2048} className="input-field mt-1" placeholder="https://example.com/your-profile" value={values[urlKey] || ''} onChange={(event) => set(urlKey, event.target.value)} />
                    </label>
                  </div>
                ))}
              </div>
            </section>
          </div>
          <aside className="admin-preview-frame h-fit">
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-[var(--text-muted)]">Footer preview</p>
            <div className="mt-3 flex min-h-[3rem] flex-wrap gap-2">
              <AnimatePresence>
                {liveLinks.map((label) => (
                  <motion.span key={label} layout initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.8 }} className="inline-flex items-center gap-1.5 rounded-full bg-[var(--surface-elevated)] px-3 py-1.5 text-xs font-bold shadow-sm">
                    <Link2 size={12} className="text-[var(--brand-blue)]" /> {label}
                  </motion.span>
                ))}
              </AnimatePresence>
              {!liveLinks.length ? <p className="text-sm text-[var(--text-muted)]">No links will be shown.</p> : null}
            </div>
            <p className="mt-3 text-xs text-[var(--text-muted)]">{liveLinks.length} link{liveLinks.length === 1 ? '' : 's'} visible after saving.</p>
          </aside>
        </div>
      )}
      <SaveBar dirty={settings.dirty} saving={settings.saving} onReset={settings.reset} label="Save footer links" />
    </form>
  )
}
