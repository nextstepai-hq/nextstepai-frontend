import { useEffect, useState } from 'react'
import { useDropzone } from 'react-dropzone'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { Download, Eye, File, FileImage, FileText, FolderOpen, RefreshCw, Search, Trash2, UploadCloud, X } from 'lucide-react'
import toast from 'react-hot-toast'
import { adminAPI } from '../../services/api'
import { EmptyState } from '../AppShell'
import { AdminSectionHeader, ConfirmDialog, listItem, Pager, SkeletonCards } from './AdminUI'
import usePagedList from './usePagedList'
import { apiErrorMessage, formatDate } from './adminErrors'

const ACCEPT = {
  'application/pdf': ['.pdf'],
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': ['.docx'],
  'image/jpeg': ['.jpg', '.jpeg'],
  'image/png': ['.png'],
  'image/webp': ['.webp'],
}
const MAX_BYTES = 10 * 1024 * 1024

const fileKind = (mime = '') => {
  if (mime.startsWith('image/')) return { icon: FileImage, tone: 'ns-tint-lilac', label: 'Image' }
  if (mime === 'application/pdf') return { icon: FileText, tone: 'ns-tint-orange', label: 'PDF' }
  if (mime.includes('word')) return { icon: FileText, tone: 'ns-tint-blue', label: 'DOCX' }
  return { icon: File, tone: 'ns-tint-green', label: 'File' }
}

const formatSize = (bytes) => {
  if (!Number.isFinite(bytes)) return '—'
  return bytes < 1024 * 1024 ? `${Math.max(1, Math.ceil(bytes / 1024))} KB` : `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

const fetchBlob = async (asset) => (await adminAPI.downloadMedia(asset.id)).data

const MediaLibrary = () => {
  const reduceMotion = useReducedMotion()
  const list = usePagedList(adminAPI.getMedia, { label: 'media', perPage: 24 })
  const [queue, setQueue] = useState([]) // { file, progress, error }
  const [usage, setUsage] = useState('')
  const [uploading, setUploading] = useState(false)
  const [confirm, setConfirm] = useState(null)
  const [deleting, setDeleting] = useState(false)
  const [preview, setPreview] = useState(null) // { name, url }

  useEffect(() => () => { if (preview?.url) URL.revokeObjectURL(preview.url) }, [preview])

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    accept: ACCEPT,
    maxSize: MAX_BYTES,
    multiple: true,
    disabled: uploading,
    onDrop: (accepted, rejected) => {
      rejected.forEach(({ file, errors }) => toast.error(`${file.name}: ${errors[0]?.code === 'file-too-large' ? 'larger than 10 MB' : 'unsupported file type'}`))
      if (accepted.length) setQueue((current) => [...current, ...accepted.map((file) => ({ file, progress: 0, error: '' }))])
    },
  })

  const uploadAll = async () => {
    setUploading(true)
    let uploaded = 0
    for (let index = 0; index < queue.length; index += 1) {
      const item = queue[index]
      if (item.progress === 100 && !item.error) continue
      const formData = new FormData()
      formData.append('file', item.file)
      if (usage.trim()) formData.append('usage', usage.trim())
      try {
        await adminAPI.uploadMedia(formData, {
          onUploadProgress: (event) => {
            if (!event.total) return
            const progress = Math.round((event.loaded / event.total) * 100)
            setQueue((current) => current.map((entry, i) => (i === index ? { ...entry, progress: Math.min(99, progress) } : entry)))
          },
        })
        uploaded += 1
        setQueue((current) => current.map((entry, i) => (i === index ? { ...entry, progress: 100, error: '' } : entry)))
      } catch (error) {
        const message = apiErrorMessage(error, 'Upload failed')
        setQueue((current) => current.map((entry, i) => (i === index ? { ...entry, error: message } : entry)))
      }
    }
    setUploading(false)
    if (uploaded) {
      toast.success(`${uploaded} file${uploaded === 1 ? '' : 's'} uploaded privately`)
      list.reload()
    }
    // Keep failed items visible so they can be retried; clear finished ones.
    setQueue((current) => current.filter((entry) => entry.error))
  }

  const download = async (asset) => {
    try {
      const url = URL.createObjectURL(await fetchBlob(asset))
      const link = document.createElement('a')
      link.href = url
      link.download = asset.original_name
      link.click()
      window.setTimeout(() => URL.revokeObjectURL(url), 1000)
    } catch (error) {
      toast.error(apiErrorMessage(error, 'Failed to download media'))
    }
  }

  const openPreview = async (asset) => {
    try {
      setPreview({ name: asset.original_name, url: URL.createObjectURL(await fetchBlob(asset)) })
    } catch (error) {
      toast.error(apiErrorMessage(error, 'Failed to load preview'))
    }
  }

  const remove = async () => {
    setDeleting(true)
    try {
      await adminAPI.deleteMedia(confirm.asset.id)
      toast.success('Media deleted')
      setConfirm(null)
      list.reload()
    } catch (error) {
      toast.error(apiErrorMessage(error, 'Failed to delete media'))
    } finally {
      setDeleting(false)
    }
  }

  return (
    <div>
      <AdminSectionHeader icon={FolderOpen} tone="lilac" title="Media library" description="Private files for the team. Files are only downloadable by authorized admins." />

      <div className="grid gap-4 lg:grid-cols-[1.3fr_1fr]">
        <div {...getRootProps({ className: `admin-dropzone ${isDragActive ? 'admin-dropzone--active' : ''}` })}>
          <input {...getInputProps()} aria-label="Choose files to upload" />
          <motion.span
            className="flex h-14 w-14 items-center justify-center rounded-2xl ns-tint-blue"
            animate={reduceMotion ? undefined : { y: isDragActive ? -6 : [0, -4, 0] }}
            transition={isDragActive ? { duration: 0.2 } : { duration: 2.4, repeat: Infinity, ease: 'easeInOut' }}
          >
            <UploadCloud size={28} />
          </motion.span>
          <p className="text-base font-bold">{isDragActive ? 'Drop files to add them' : 'Drag & drop files here'}</p>
          <p className="text-xs text-[var(--text-secondary)]">or click to browse · PDF, DOCX, JPG, PNG, WebP · up to 10 MB each</p>
        </div>

        <div className="admin-subpanel flex flex-col">
          <label className="text-sm font-semibold">
            Usage note <span className="font-normal text-[var(--text-muted)]">(optional)</span>
            <input maxLength={200} className="input-field mt-1 !py-2.5" placeholder="e.g. Course thumbnail" value={usage} onChange={(event) => setUsage(event.target.value)} />
          </label>
          <div className="mt-3 max-h-40 flex-1 space-y-2 overflow-y-auto">
            <AnimatePresence initial={false}>
              {queue.map((item, index) => (
                <motion.div key={`${item.file.name}-${index}`} layout initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, x: 20 }} className="rounded-xl bg-[var(--surface-elevated)] p-2.5">
                  <div className="flex items-center justify-between gap-2 text-xs font-semibold">
                    <span className="truncate">{item.file.name}</span>
                    {!uploading ? (
                      <button type="button" className="admin-icon-btn !h-6 !w-6" aria-label={`Remove ${item.file.name}`} onClick={() => setQueue((current) => current.filter((_, i) => i !== index))}><X size={13} /></button>
                    ) : <span className="tabular-nums text-[var(--text-muted)]">{item.progress}%</span>}
                  </div>
                  <div className="ns-progress-track mt-1.5"><div className="ns-progress-fill" style={{ transform: `scaleX(${item.progress / 100})` }} /></div>
                  {item.error ? <p className="mt-1 text-xs text-red-500">{item.error}</p> : null}
                </motion.div>
              ))}
            </AnimatePresence>
            {!queue.length ? <p className="pt-2 text-xs text-[var(--text-muted)]">Files you add will queue here.</p> : null}
          </div>
          <button type="button" className="btn-primary mt-3 !py-3" disabled={!queue.length || uploading} onClick={uploadAll}>
            <UploadCloud size={17} /> {uploading ? 'Uploading…' : queue.length ? `Upload ${queue.length} file${queue.length === 1 ? '' : 's'}` : 'Upload files'}
          </button>
        </div>
      </div>

      <div className="mb-5 mt-8 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:max-w-sm">
          <Search size={16} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" />
          <input type="search" aria-label="Search media" className="input-field !pl-11" placeholder="Search by file name" value={list.search} onChange={(event) => list.setSearch(event.target.value)} />
        </div>
        <button type="button" className="btn-secondary !py-2.5" onClick={list.reload}><RefreshCw size={15} className={list.loading ? 'animate-spin' : ''} /> Refresh</button>
      </div>

      {list.loading && !list.rows.length ? <SkeletonCards count={8} /> : null}
      {!list.loading && !list.rows.length ? (
        <EmptyState icon={FolderOpen} title={list.search ? 'No files match your search' : 'Your library is empty'} description={list.search ? 'Try another file name.' : 'Upload your first file using the drop zone above.'} />
      ) : null}

      {list.rows.length ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          <AnimatePresence mode="popLayout">
            {list.rows.map((asset, index) => {
              const kind = fileKind(asset.mime_type)
              const Icon = kind.icon
              return (
                <motion.article key={asset.id} layout={!reduceMotion} custom={index} variants={listItem} initial={reduceMotion ? false : 'hidden'} animate="visible" exit={{ opacity: 0, scale: 0.92 }} className="admin-record !p-3">
                  <div className={`admin-file-thumb ${kind.tone}`}>
                    <Icon size={36} />
                    <span className="absolute bottom-2 left-2 rounded-md bg-[var(--surface-elevated)] px-1.5 py-0.5 text-[10px] font-extrabold text-[var(--text-secondary)]">{kind.label}</span>
                  </div>
                  <p className="mt-3 truncate text-sm font-bold" title={asset.original_name}>{asset.original_name}</p>
                  <p className="text-xs text-[var(--text-muted)]">{formatSize(asset.size)} · {formatDate(asset.created_at)}</p>
                  {asset.usage ? <p className="mt-1 truncate text-xs text-[var(--text-secondary)]" title={asset.usage}>{asset.usage}</p> : null}
                  <div className="mt-3 flex gap-1 border-t border-[var(--border-soft)] pt-2">
                    {asset.mime_type?.startsWith('image/') ? (
                      <button type="button" className="admin-icon-btn" aria-label={`Preview ${asset.original_name}`} title="Preview" onClick={() => openPreview(asset)}><Eye size={16} /></button>
                    ) : null}
                    <button type="button" className="admin-icon-btn" aria-label={`Download ${asset.original_name}`} title="Download" onClick={() => download(asset)}><Download size={16} /></button>
                    <button type="button" className="admin-icon-btn admin-icon-btn--danger ml-auto" aria-label={`Delete ${asset.original_name}`} title="Delete" onClick={() => setConfirm({ asset, title: 'Delete this file?', message: `"${asset.original_name}" will be permanently removed.`, confirmLabel: 'Delete', tone: 'danger' })}><Trash2 size={16} /></button>
                  </div>
                </motion.article>
              )
            })}
          </AnimatePresence>
        </div>
      ) : null}

      <Pager page={list.page} pages={list.pages} total={list.total} onChange={list.setPage} disabled={list.loading} />

      <ConfirmDialog request={confirm} busy={deleting} onCancel={() => setConfirm(null)} onConfirm={remove} />

      <AnimatePresence>
        {preview ? (
          <motion.div className="admin-drawer-backdrop admin-drawer-backdrop--center" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setPreview(null)} onKeyDown={(event) => { if (event.key === 'Escape') setPreview(null) }} role="dialog" aria-modal="true" aria-label={`Preview of ${preview.name}`}>
            <motion.figure initial={{ scale: 0.92, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.95, opacity: 0 }} className="relative max-h-[85vh] max-w-[90vw]" onClick={(event) => event.stopPropagation()}>
              <img src={preview.url} alt={preview.name} className="max-h-[80vh] max-w-full rounded-2xl object-contain shadow-2xl" />
              <figcaption className="mt-2 text-center text-sm font-semibold text-white">{preview.name}</figcaption>
              <button type="button" autoFocus className="absolute -right-3 -top-3 flex h-9 w-9 items-center justify-center rounded-full bg-[var(--surface-elevated)] shadow-lg" aria-label="Close preview" onClick={() => setPreview(null)}><X size={16} /></button>
            </motion.figure>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  )
}

export default MediaLibrary
