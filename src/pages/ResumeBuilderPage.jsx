import { useEffect, useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import { ArrowLeft, ArrowRight, Award, Briefcase, Check, Download, FileText, GraduationCap, ImagePlus, Plus, Printer, Save, ScanSearch, Sparkles, Trash2, UploadCloud, UserRound, Wand2 } from 'lucide-react'
import toast from 'react-hot-toast'
import { PageContainer, SectionCard, LoadingScreen } from '../components/AppShell'
import ImageCropModal from '../components/ImageCropModal'
import { useDocumentMeta } from '../hooks/useDocumentMeta'
import { resumeAPI } from '../services/api'
import { resolveMediaUrl } from '../services/mediaUrl'

const templateCatalog = [
  { id: 'TEMPL_CLASSIC_SERIF', name: 'Classic Serif', bestFor: 'Finance, Law, Senior Managers', accent: 'bg-[var(--brand-cream)]' },
  { id: 'TEMPL_TECH_MINIMAL', name: 'Tech Minimal', bestFor: 'Software, Data, Product, Startups', accent: 'bg-[var(--brand-sky)]' },
  { id: 'TEMPL_CREATIVE_MODERN', name: 'Creative Modern', bestFor: 'Design, Marketing, Media, Brand Roles', accent: 'bg-[var(--brand-orange)]/18' },
  { id: 'TEMPL_EXECUTIVE_BOLD', name: 'Executive Bold', bestFor: 'Director, Head, C-Suite Profiles', accent: 'bg-[var(--brand-charcoal)]/16' },
  { id: 'TEMPL_GLOBAL_PRO', name: 'Global Pro', bestFor: 'General international applications', accent: 'bg-[var(--brand-green)]/15' },
]

const emptyResumeData = {
  personal_info: {
    full_name: '',
    professional_title: '',
    email: '',
    phone: '',
    linkedin_url: '',
    location: '',
    photo_url_placeholder: '',
  },
  summary: '',
  skills: {
    hard_skills: [],
    soft_skills: [],
    tools_technologies: [],
  },
  work_experience: [],
  education: [],
  languages: [],
  certifications: [],
}

const ResumeBuilderPage = () => {
  useDocumentMeta({
    title: 'Resume Builder | NextStep AI',
    description: 'Generate ATS-focused professional resumes with AI, editable sections, photo support, and multiple templates.',
    robots: 'noindex, follow',
  })

  const [resumes, setResumes] = useState([])
  const [selectedResumeId, setSelectedResumeId] = useState(null)
  const [editorState, setEditorState] = useState(null)
  const [loading, setLoading] = useState(true)
  const [generating, setGenerating] = useState(false)
  const [saving, setSaving] = useState(false)
  const [uploadingPhoto, setUploadingPhoto] = useState(false)
  const [photoToCrop, setPhotoToCrop] = useState(null)
  const [improvingExisting, setImprovingExisting] = useState(false)
  const [existingResumeFile, setExistingResumeFile] = useState(null)
  const [gapAnalysis, setGapAnalysis] = useState(null)
  const [builderView, setBuilderView] = useState('home')
  const [currentStep, setCurrentStep] = useState(1)
  const [form, setForm] = useState({
    prompt: '',
    target_role: '',
    industry: '',
    experience_level: '',
    raw_input: '',
  })

  useEffect(() => {
    fetchResumes()
  }, [])

  const selectedResume = useMemo(
    () => resumes.find((item) => item.id === selectedResumeId) || null,
    [resumes, selectedResumeId],
  )

  const fetchResumes = async () => {
    try {
      const { data } = await resumeAPI.getAll()
      const list = Array.isArray(data) ? data : []
      setResumes(list)
      if (list[0]) {
        setSelectedResumeId(list[0].id)
        setEditorState(normalizeResume(list[0]))
        setCurrentStep(1)
      }
    } catch (error) {
      toast.error('Failed to load resumes')
    } finally {
      setLoading(false)
    }
  }

  const handleGenerate = async (event) => {
    event.preventDefault()
    setGenerating(true)

    try {
      const { data } = await resumeAPI.generate({
        ...form,
        raw_input: form.raw_input || form.prompt,
        has_photo: Boolean(selectedResume?.photo_url || editorState?.photo_url),
      })

      const normalized = normalizeResume(data)
      setResumes((current) => [data, ...current])
      setSelectedResumeId(data.id)
      setEditorState(normalized)
      setCurrentStep(1)
      toast.success('Resume generated successfully')
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to generate resume')
    } finally {
      setGenerating(false)
    }
  }

  const handleSave = async () => {
    if (!selectedResumeId || !editorState) return

    setSaving(true)

    try {
      const payload = {
        title: editorState.resume_data.personal_info.professional_title || 'Professional Resume',
        target_role: editorState.target_role,
        industry: editorState.industry,
        experience_level: editorState.experience_level,
        meta_data: editorState.meta_data,
        resume_data: editorState.resume_data,
      }

      const { data } = await resumeAPI.update(selectedResumeId, payload)
      const normalized = normalizeResume(data)
      setResumes((current) => current.map((item) => (item.id === data.id ? data : item)))
      setEditorState(normalized)
      toast.success('Resume updated')
    } catch (error) {
      toast.error('Failed to save resume')
    } finally {
      setSaving(false)
    }
  }

  const handleImproveExisting = async (event) => {
    event.preventDefault()

    if (!existingResumeFile) {
      toast.error('Please upload an existing resume PDF')
      return
    }

    const formData = new FormData()
    formData.append('resume', existingResumeFile)
    formData.append('target_role', form.target_role || 'Professional Role')
    formData.append('industry', form.industry || '')
    formData.append('experience_level', form.experience_level || '')
    formData.append('prompt', form.prompt || 'Improve my existing resume for international ATS standards')

    setImprovingExisting(true)

    try {
      const { data } = await resumeAPI.improveExisting(formData)
      const createdResume = data.resume
      setGapAnalysis(data.gap_analysis || null)
      setResumes((current) => [createdResume, ...current])
      setSelectedResumeId(createdResume.id)
      setEditorState(normalizeResume(createdResume))
      setCurrentStep(1)
      toast.success('Existing resume improved successfully')
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to improve existing resume')
    } finally {
      setImprovingExisting(false)
    }
  }

  const handlePhotoUpload = async (event) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file || !selectedResumeId) return
    if (!['image/jpeg', 'image/png'].includes(file.type)) {
      toast.error('Please choose a JPG or PNG image')
      return
    }
    if (file.size > 4 * 1024 * 1024) {
      toast.error('Resume photos must be 4 MB or smaller')
      return
    }
    setPhotoToCrop(file)
  }

  const handleApplyPhotoCrop = async (blob) => {
    if (!selectedResumeId) return
    const formData = new FormData()
    formData.append('image', new File([blob], 'resume-photo.jpg', { type: 'image/jpeg' }))
    setUploadingPhoto(true)

    try {
      const { data } = await resumeAPI.uploadPhoto(selectedResumeId, formData)
      const normalized = normalizeResume(data)
      setResumes((current) => current.map((item) => (item.id === data.id ? data : item)))
      setEditorState(normalized)
      setPhotoToCrop(null)
      toast.success('Resume photo uploaded')
    } catch (error) {
      toast.error(error.response?.data?.message || 'Photo upload failed')
    } finally {
      setUploadingPhoto(false)
    }
  }

  const handlePrintResume = () => {
    if (!editorState) return

    const popup = window.open('', '_blank', 'width=960,height=1200')
    if (!popup) {
      toast.error('Popup blocked. Please allow popups to export PDF.')
      return
    }

    const data = editorState.resume_data
    const personal = data.personal_info || {}
    const photoUrl = resolveMediaUrl(editorState.photo_url || personal.photo_url_placeholder)
    popup.addEventListener('load', () => popup.print(), { once: true })
    const experiences = (data.work_experience || []).map((item) => `
      <section style="margin-bottom:20px;">
        <h3 style="margin:0 0 6px;font-size:18px;">${escapeHtml(item.role || '')} - ${escapeHtml(item.company || '')}</h3>
        <p style="margin:0 0 8px;color:#555;">${escapeHtml(item.location || '')} | ${escapeHtml(item.duration || '')}</p>
        <ul style="margin:0;padding-left:18px;">${(item.achievements || []).map((point) => `<li style="margin-bottom:6px;">${escapeHtml(point)}</li>`).join('')}</ul>
      </section>
    `).join('')

    const education = (data.education || []).map((item) => `
      <section style="margin-bottom:14px;">
        <h3 style="margin:0 0 6px;font-size:16px;">${escapeHtml(item.degree || '')}</h3>
        <p style="margin:0;color:#555;">${escapeHtml(item.institution || '')} | ${escapeHtml(item.year || '')} ${item.gpa_or_honors ? `| ${escapeHtml(item.gpa_or_honors)}` : ''}</p>
      </section>
    `).join('')

    popup.document.write(`
      <html>
      <head>
        <title>${escapeHtml(personal.full_name || 'Resume')}</title>
        <style>
          body { font-family: Arial, sans-serif; color: #111; margin: 36px; line-height: 1.45; }
          h1,h2,h3 { margin: 0; }
          .muted { color: #555; }
          .section { margin-top: 28px; }
          .chips { margin-top: 10px; }
          .chip { display: inline-block; margin: 0 8px 8px 0; padding: 6px 10px; background: #eef4fb; border-radius: 999px; font-size: 12px; }
          .resume-header { display: flex; align-items: flex-start; justify-content: space-between; gap: 24px; }
          .resume-photo { width: 112px; height: 140px; object-fit: cover; border-radius: 8px; }
        </style>
      </head>
      <body>
        <div class="resume-header">
          <div>
            <h1 style="font-size:32px;">${escapeHtml(personal.full_name || '')}</h1>
            <p class="muted" style="margin-top:8px;">${escapeHtml(personal.professional_title || '')}</p>
            <p class="muted" style="margin-top:8px;">${escapeHtml(personal.email || '')} ${personal.phone ? `| ${escapeHtml(personal.phone)}` : ''} ${personal.linkedin_url ? `| ${escapeHtml(personal.linkedin_url)}` : ''}</p>
            <p class="muted">${escapeHtml(personal.location || '')}</p>
          </div>
          ${photoUrl ? `<img class="resume-photo" src="${escapeHtml(photoUrl)}" alt="Profile photo">` : ''}
        </div>

        <div class="section">
          <h2 style="font-size:20px;">Professional Summary</h2>
          <p style="margin-top:10px;">${escapeHtml(data.summary || '')}</p>
        </div>

        <div class="section">
          <h2 style="font-size:20px;">Skills</h2>
          <div class="chips">${[...(data.skills?.hard_skills || []), ...(data.skills?.tools_technologies || []), ...(data.skills?.soft_skills || [])].map((item) => `<span class="chip">${escapeHtml(item)}</span>`).join('')}</div>
        </div>

        <div class="section">
          <h2 style="font-size:20px;">Experience</h2>
          <div style="margin-top:12px;">${experiences}</div>
        </div>

        <div class="section">
          <h2 style="font-size:20px;">Education</h2>
          <div style="margin-top:12px;">${education}</div>
        </div>
      </body>
      </html>
    `)
    popup.document.close()
    popup.focus()
  }

  const handleDownloadResume = async (format) => {
    if (!selectedResumeId) return

    try {
      const response = await resumeAPI.download(selectedResumeId, format)
      const blob = new Blob([response.data], {
        type: format === 'pdf'
          ? 'application/pdf'
          : 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      })
      const url = window.URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = `${(editorState?.target_role || 'resume').replaceAll(' ', '_')}_resume.${format}`
      document.body.appendChild(link)
      link.click()
      link.remove()
      window.URL.revokeObjectURL(url)
    } catch (error) {
      toast.error(`Failed to download ${format.toUpperCase()}`)
    }
  }

  const updateMeta = (field, value) => {
    setEditorState((current) => ({
      ...current,
      meta_data: {
        ...current.meta_data,
        [field]: value,
      },
    }))
  }

  const updatePersonal = (field, value) => {
    setEditorState((current) => ({
      ...current,
      resume_data: {
        ...current.resume_data,
        personal_info: {
          ...current.resume_data.personal_info,
          [field]: value,
        },
      },
    }))
  }

  const updateResumeData = (field, value) => {
    setEditorState((current) => ({
      ...current,
      resume_data: {
        ...current.resume_data,
        [field]: value,
      },
    }))
  }

  const updateSkills = (field, value) => {
    setEditorState((current) => ({
      ...current,
      resume_data: {
        ...current.resume_data,
        skills: {
          ...current.resume_data.skills,
          [field]: splitList(value),
        },
      },
    }))
  }

  const updateExperience = (index, field, value) => {
    setEditorState((current) => {
      const next = [...current.resume_data.work_experience]
      next[index] = { ...next[index], [field]: field === 'achievements' ? splitLines(value) : value }
      return {
        ...current,
        resume_data: { ...current.resume_data, work_experience: next },
      }
    })
  }

  const updateEducation = (index, field, value) => {
    setEditorState((current) => {
      const next = [...current.resume_data.education]
      next[index] = { ...next[index], [field]: value }
      return {
        ...current,
        resume_data: { ...current.resume_data, education: next },
      }
    })
  }

  const addExperience = () => {
    updateResumeData('work_experience', [
      ...editorState.resume_data.work_experience,
      { company: '', role: '', location: '', duration: '', achievements: [] },
    ])
  }

  const removeExperience = (index) => {
    updateResumeData('work_experience', editorState.resume_data.work_experience.filter((_, itemIndex) => itemIndex !== index))
  }

  const addEducation = () => {
    updateResumeData('education', [
      ...editorState.resume_data.education,
      { degree: '', institution: '', year: '', gpa_or_honors: '' },
    ])
  }

  const removeEducation = (index) => {
    updateResumeData('education', editorState.resume_data.education.filter((_, itemIndex) => itemIndex !== index))
  }

  const openResume = (resume) => {
    setSelectedResumeId(resume.id)
    setEditorState(normalizeResume(resume))
    setCurrentStep(1)
    setBuilderView('home')
  }

  const startNewResume = () => {
    setEditorState(null)
    setSelectedResumeId(null)
    setGapAnalysis(null)
    setForm({ prompt: '', target_role: '', industry: '', experience_level: '', raw_input: '' })
    setExistingResumeFile(null)
    setBuilderView('experience')
  }

  if (loading) {
    return <LoadingScreen label="Loading resume builder..." />
  }

  const steps = [
    { number: 1, label: 'About you', icon: UserRound, hint: 'Contact details & summary' },
    { number: 2, label: 'Experience', icon: Briefcase, hint: 'Make your impact clear' },
    { number: 3, label: 'Education', icon: GraduationCap, hint: 'Your learning journey' },
    { number: 4, label: 'Skills', icon: Sparkles, hint: 'Show what you do best' },
    { number: 5, label: 'Finish', icon: Award, hint: 'Style & download' },
  ]
  const experienceLevels = ['No experience', 'Entry-level', 'Mid-level', 'Senior']

  return (
    <PageContainer>
      {!editorState ? (
        <div className="mx-auto max-w-6xl">
          <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
            <div>
              <span className="eyebrow"><Sparkles size={14} /> Your next step starts here</span>
              <h1 className="mt-4 text-4xl font-extrabold tracking-tight sm:text-5xl">
                Make a resume that <span className="text-[var(--brand-blue)]">opens doors.</span>
              </h1>
              <p className="mt-3 max-w-2xl text-lg leading-relaxed text-[var(--text-secondary)]">
                Build it one easy step at a time. We’ll help you create a clear, professional resume that’s ready for your next opportunity.
              </p>
            </div>
            {resumes.length > 0 && builderView === 'home' ? (
              <button type="button" onClick={startNewResume} className="btn-primary">
                <Plus size={18} /> New resume
              </button>
            ) : null}
          </div>

          {builderView === 'home' ? (
            <div className="space-y-8">
              <SectionCard className="overflow-hidden border-0 bg-gradient-to-br from-[var(--brand-blue)]/10 via-[var(--surface-elevated)] to-[var(--brand-orange)]/10 p-0">
                <div className="grid items-center gap-8 p-6 sm:p-10 lg:grid-cols-[1.1fr_0.9fr]">
                  <div>
                    <span className="badge-soft"><Check size={15} className="text-[var(--brand-green)]" /> Simple, guided & ATS-friendly</span>
                    <h2 className="mt-5 max-w-xl text-3xl font-extrabold leading-tight sm:text-4xl">Your experience deserves to stand out.</h2>
                    <p className="mt-4 max-w-xl leading-7 text-[var(--text-secondary)]">
                      Start from scratch with a little help from AI, or polish a resume you already have. No complicated forms — just one step at a time.
                    </p>
                    <div className="mt-6 flex flex-wrap gap-3">
                      <button type="button" onClick={startNewResume} className="btn-primary">
                        Create my resume <ArrowRight size={17} />
                      </button>
                      <button type="button" onClick={() => setBuilderView('improve')} className="btn-secondary">
                        <UploadCloud size={17} /> Improve my resume
                      </button>
                    </div>
                    <p className="mt-4 text-xs text-[var(--text-muted)]">Free to start · Save your progress · Download when you’re ready</p>
                  </div>
                  <div className="mx-auto w-full max-w-sm rotate-1 rounded-2xl border border-[var(--border-soft)] bg-[var(--surface-elevated)] p-5 shadow-2xl sm:p-7">
                    <div className="flex items-center gap-4 border-b border-[var(--border-soft)] pb-4">
                      <div className="flex h-14 w-14 items-center justify-center rounded-full bg-[var(--brand-blue)]/10 text-[var(--brand-blue)]"><UserRound size={27} /></div>
                      <div className="flex-1">
                        <div className="h-3 w-32 rounded-full bg-[var(--text-primary)]/80" />
                        <div className="mt-2 h-2 w-24 rounded-full bg-[var(--brand-orange)]/70" />
                      </div>
                    </div>
                    <div className="mt-5 space-y-4">
                      {[['PROFILE', 'w-16'], ['EXPERIENCE', 'w-24'], ['EDUCATION', 'w-20']].map(([label, width]) => (
                        <div key={label}>
                          <div className={`h-2 rounded-full bg-[var(--brand-blue)]/50 ${width}`} />
                          <div className="mt-2 h-2 w-full rounded-full bg-[var(--border-soft)]" />
                          <div className="mt-1.5 h-2 w-4/5 rounded-full bg-[var(--border-soft)]" />
                        </div>
                      ))}
                    </div>
                    <div className="mt-5 flex gap-2">
                      {[0, 1, 2, 3].map((item) => <span key={item} className="h-5 w-12 rounded-full bg-[var(--brand-blue)]/10" />)}
                    </div>
                  </div>
                </div>
              </SectionCard>

              <div className="grid gap-4 md:grid-cols-3">
                {[
                  { icon: UserRound, title: 'Made for you', text: 'Start with your experience level and get guidance that fits.' },
                  { icon: Wand2, title: 'AI-powered help', text: 'Turn your background into clear, confident resume content.' },
                  { icon: FileText, title: 'Ready to share', text: 'Choose a clean design and export your finished resume.' },
                ].map(({ icon: Icon, title, text }) => (
                  <SectionCard key={title}>
                    <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-2xl bg-[var(--brand-blue)]/10 text-[var(--brand-blue)]"><Icon size={21} /></div>
                    <h3 className="font-bold">{title}</h3>
                    <p className="mt-2 text-sm leading-6 text-[var(--text-secondary)]">{text}</p>
                  </SectionCard>
                ))}
              </div>

              {resumes.length > 0 ? (
                <section>
                  <div className="mb-4 flex items-end justify-between gap-4">
                    <div>
                      <h2 className="text-2xl font-bold">Pick up where you left off</h2>
                      <p className="mt-1 text-sm text-[var(--text-secondary)]">Your saved resumes are right here.</p>
                    </div>
                  </div>
                  <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                    {resumes.map((resume) => (
                      <button key={resume.id} type="button" onClick={() => openResume(resume)} className="glass-card text-left">
                        <div className="flex items-center gap-3">
                          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[var(--brand-orange)]/12 text-[var(--brand-orange)]"><FileText size={20} /></div>
                          <div className="min-w-0 flex-1">
                            <p className="truncate font-bold">{resume.title || resume.target_role || 'Professional Resume'}</p>
                            <p className="mt-1 truncate text-xs text-[var(--text-secondary)]">{resume.meta_data?.recommended_template_id || 'Ready to edit'}</p>
                          </div>
                          <ArrowRight size={17} className="text-[var(--text-muted)]" />
                        </div>
                      </button>
                    ))}
                  </div>
                </section>
              ) : null}
            </div>
          ) : null}

          {builderView === 'experience' ? (
            <SectionCard className="mx-auto max-w-3xl px-6 py-8 sm:px-12 sm:py-12">
              <button type="button" onClick={() => setBuilderView('home')} className="mb-8 inline-flex items-center gap-2 text-sm font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)]">
                <ArrowLeft size={16} /> Back
              </button>
              <div className="mx-auto max-w-2xl text-center">
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[var(--brand-orange)]/12 text-[var(--brand-orange)]"><Briefcase size={26} /></div>
                <p className="mt-5 text-sm font-bold uppercase tracking-[0.16em] text-[var(--brand-blue)]">Step 1 of 2 · Getting started</p>
                <h2 className="mt-3 text-3xl font-extrabold sm:text-4xl">How much work experience do you have?</h2>
                <p className="mt-3 text-[var(--text-secondary)]">We’ll tailor the tips and examples to where you are in your career.</p>
                <div className="mt-8 grid gap-3 sm:grid-cols-2">
                  {experienceLevels.map((level) => (
                    <button key={level} type="button" onClick={() => setForm((current) => ({ ...current, experience_level: level }))} className={`rounded-2xl border px-5 py-5 text-left font-bold transition ${form.experience_level === level ? 'border-[var(--brand-blue)] bg-[var(--brand-blue)]/10 text-[var(--brand-blue)] shadow-sm' : 'border-[var(--border-strong)] bg-[var(--surface-elevated)] hover:border-[var(--brand-blue)]/50'}`}>
                      <span className="flex items-center justify-between gap-3">{level}{form.experience_level === level ? <Check size={18} /> : null}</span>
                    </button>
                  ))}
                </div>
                <button type="button" disabled={!form.experience_level} onClick={() => setBuilderView('brief')} className="btn-primary mt-8 w-full sm:max-w-sm">
                  Continue <ArrowRight size={18} />
                </button>
                <p className="mt-4 text-xs text-[var(--text-muted)]">You can always change your answers later.</p>
              </div>
            </SectionCard>
          ) : null}

          {builderView === 'brief' ? (
            <SectionCard className="mx-auto max-w-3xl p-6 sm:p-10">
              <button type="button" onClick={() => setBuilderView('experience')} className="mb-6 inline-flex items-center gap-2 text-sm font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)]">
                <ArrowLeft size={16} /> Back
              </button>
              <div className="mb-7">
                <span className="eyebrow"><Sparkles size={14} /> Step 2 of 2 · Tell us about yourself</span>
                <h2 className="mt-4 text-3xl font-extrabold">Let’s build your first draft.</h2>
                <p className="mt-2 leading-7 text-[var(--text-secondary)]">A few details help our AI create a resume that sounds like you. You can edit everything after.</p>
              </div>
              <form onSubmit={handleGenerate} className="space-y-5">
                <div className="grid gap-4 sm:grid-cols-2">
                  <label className="space-y-2 text-sm font-semibold">Role you want
                    <input className="input-field mt-2" placeholder="e.g. Frontend Developer" value={form.target_role} onChange={(event) => setForm((current) => ({ ...current, target_role: event.target.value }))} />
                  </label>
                  <label className="space-y-2 text-sm font-semibold">Industry
                    <input className="input-field mt-2" placeholder="e.g. Technology" value={form.industry} onChange={(event) => setForm((current) => ({ ...current, industry: event.target.value }))} />
                  </label>
                </div>
                <label className="block text-sm font-semibold">Your background
                  <textarea value={form.prompt} onChange={(event) => setForm((current) => ({ ...current, prompt: event.target.value }))} className="input-field mt-2 min-h-[150px] resize-y" placeholder="Tell us about your work, studies, projects, and achievements. For example: I built websites with React, completed a design internship, and created a student event app." required />
                </label>
                <details className="rounded-2xl border border-[var(--border-soft)] bg-[var(--surface)] p-4">
                  <summary className="cursor-pointer text-sm font-semibold text-[var(--text-secondary)]">Have an old resume or extra details? (optional)</summary>
                  <textarea className="input-field mt-4 min-h-[110px] resize-y" placeholder="Paste old resume text or additional details here" value={form.raw_input} onChange={(event) => setForm((current) => ({ ...current, raw_input: event.target.value }))} />
                </details>
                <div className="flex flex-col-reverse gap-3 pt-2 sm:flex-row sm:justify-between">
                  <button type="button" onClick={() => setBuilderView('experience')} className="btn-secondary"><ArrowLeft size={17} /> Back</button>
                  <button type="submit" disabled={generating} className="btn-primary">
                    <Wand2 size={18} /> {generating ? 'Creating your draft...' : 'Create my first draft'}
                  </button>
                </div>
              </form>
            </SectionCard>
          ) : null}

          {builderView === 'improve' ? (
            <SectionCard className="mx-auto max-w-3xl p-6 sm:p-10">
              <button type="button" onClick={() => setBuilderView('home')} className="mb-6 inline-flex items-center gap-2 text-sm font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)]">
                <ArrowLeft size={16} /> Back
              </button>
              <div className="mb-7">
                <span className="eyebrow"><UploadCloud size={14} /> Improve an existing resume</span>
                <h2 className="mt-4 text-3xl font-extrabold">Let’s give your resume a boost.</h2>
                <p className="mt-2 leading-7 text-[var(--text-secondary)]">Upload a PDF and we’ll look for ways to make it clearer and more ATS-friendly.</p>
              </div>
              <form onSubmit={handleImproveExisting} className="space-y-5">
                <label className="flex cursor-pointer flex-col items-center rounded-2xl border-2 border-dashed border-[var(--border-strong)] bg-[var(--surface)] px-6 py-10 text-center transition hover:border-[var(--brand-blue)]">
                  <UploadCloud size={30} className="text-[var(--brand-blue)]" />
                  <span className="mt-3 font-bold">{existingResumeFile ? existingResumeFile.name : 'Choose your resume PDF'}</span>
                  <span className="mt-1 text-sm text-[var(--text-secondary)]">PDF format · Your uploaded file is used to create an editable improved draft</span>
                  <input type="file" accept=".pdf,application/pdf" className="sr-only" onChange={(event) => setExistingResumeFile(event.target.files?.[0] || null)} />
                </label>
                <div className="grid gap-4 sm:grid-cols-2">
                  <label className="text-sm font-semibold">Target role
                    <input className="input-field mt-2" placeholder="e.g. Product Designer" value={form.target_role} onChange={(event) => setForm((current) => ({ ...current, target_role: event.target.value }))} />
                  </label>
                  <label className="text-sm font-semibold">Industry
                    <input className="input-field mt-2" placeholder="e.g. Technology" value={form.industry} onChange={(event) => setForm((current) => ({ ...current, industry: event.target.value }))} />
                  </label>
                </div>
                <button type="submit" disabled={improvingExisting || !existingResumeFile} className="btn-primary w-full">
                  <Sparkles size={18} /> {improvingExisting ? 'Improving your resume...' : 'Analyze and improve'}
                </button>
              </form>
            </SectionCard>
          ) : null}
        </div>
      ) : (
        <div className="mx-auto max-w-5xl">
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
            <div>
              <span className="eyebrow"><Sparkles size={14} /> Resume builder</span>
              <h1 className="mt-3 text-3xl font-extrabold sm:text-4xl">Let’s make your next move.</h1>
            </div>
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={() => { setEditorState(null); setBuilderView('home') }} className="btn-secondary">My resumes</button>
              <button type="button" onClick={startNewResume} className="btn-secondary"><Plus size={16} /> New resume</button>
              <button type="button" onClick={handleSave} disabled={saving} className="btn-primary"><Save size={16} /> {saving ? 'Saving...' : 'Save'}</button>
            </div>
          </div>

          <SectionCard className="mb-6 p-4 sm:p-6">
            <div className="mb-4 flex items-center justify-between gap-3">
              <div>
                <p className="text-sm font-bold text-[var(--text-primary)]">Your progress</p>
                <p className="mt-1 text-xs text-[var(--text-secondary)]">Step {currentStep} of {steps.length} · Your changes are saved when you press Save.</p>
              </div>
              <span className="rounded-full bg-[var(--brand-blue)]/10 px-3 py-1.5 text-xs font-bold text-[var(--brand-blue)]">{Math.round((currentStep / steps.length) * 100)}% complete</span>
            </div>
            <div className="mb-5 h-2 overflow-hidden rounded-full bg-[var(--surface-strong)]">
              <div className="h-full rounded-full bg-[var(--brand-blue)] transition-all duration-300" style={{ width: `${(currentStep / steps.length) * 100}%` }} />
            </div>
            <div className="grid grid-cols-5 gap-2">
              {steps.map(({ number, label, icon: Icon }) => (
                <button key={number} type="button" onClick={() => setCurrentStep(number)} className={`group flex min-w-0 flex-col items-center gap-2 rounded-xl px-1 py-2 text-center transition sm:flex-row sm:justify-center sm:gap-2 ${currentStep === number ? 'text-[var(--brand-blue)]' : number < currentStep ? 'text-[var(--brand-green)]' : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'}`} aria-current={currentStep === number ? 'step' : undefined}>
                  <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full border ${number === currentStep ? 'border-[var(--brand-blue)] bg-[var(--brand-blue)] text-white' : number < currentStep ? 'border-[var(--brand-green)] bg-[var(--brand-green)]/10' : 'border-[var(--border-strong)]'}`}>{number < currentStep ? <Check size={15} /> : <Icon size={15} />}</span>
                  <span className="truncate text-[11px] font-bold sm:text-sm">{label}</span>
                </button>
              ))}
            </div>
          </SectionCard>

          <motion.div key={currentStep} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.22 }}>
            <SectionCard className="p-5 sm:p-8">
              {currentStep === 1 ? (
                <>
                  <div className="mb-7">
                    <p className="text-sm font-bold text-[var(--brand-blue)]">STEP 1 · THE BASICS</p>
                    <h2 className="mt-2 text-2xl font-extrabold sm:text-3xl">Let’s start with you.</h2>
                    <p className="mt-2 text-[var(--text-secondary)]">Add the details you want employers to see. You can skip anything you don’t have.</p>
                  </div>
                  <div className="grid gap-6 lg:grid-cols-[180px_1fr]">
                    <div>
                      <div className="flex aspect-[4/5] items-center justify-center overflow-hidden rounded-2xl border border-[var(--border-soft)] bg-[var(--surface)]">
                        {editorState.photo_url || editorState.resume_data.personal_info.photo_url_placeholder ? (
                          <img src={resolveMediaUrl(editorState.photo_url || editorState.resume_data.personal_info.photo_url_placeholder)} alt="Resume profile" className="h-full w-full object-cover" />
                        ) : <div className="px-4 text-center text-sm text-[var(--text-secondary)]"><UserRound size={28} className="mx-auto mb-2 opacity-60" />Photo optional</div>}
                      </div>
                      <label className="btn-secondary mt-3 w-full cursor-pointer text-sm">
                        <ImagePlus size={16} /> {uploadingPhoto ? 'Uploading...' : 'Add photo'}
                        <input type="file" className="sr-only" accept="image/jpeg,image/png" onChange={handlePhotoUpload} disabled={uploadingPhoto} />
                      </label>
                      <p className="mt-2 text-center text-[11px] text-[var(--text-muted)]">JPG or PNG · Max 4 MB</p>
                    </div>
                    <div className="grid content-start gap-4 sm:grid-cols-2">
                      {[
                        ['full_name', 'Full name', 'e.g. Ayesha Khan'],
                        ['professional_title', 'Professional title', 'e.g. UX Designer'],
                        ['email', 'Email address', 'you@example.com'],
                        ['phone', 'Phone number', '+1 555 0100'],
                        ['location', 'City / country', 'Lahore, Pakistan'],
                        ['linkedin_url', 'LinkedIn profile', 'linkedin.com/in/you'],
                      ].map(([field, label, placeholder]) => (
                        <label key={field} className="text-sm font-semibold">{label}
                          <input className="input-field mt-2" placeholder={placeholder} value={editorState.resume_data.personal_info[field] || ''} onChange={(event) => updatePersonal(field, event.target.value)} />
                        </label>
                      ))}
                      <label className="text-sm font-semibold">Target role
                        <input className="input-field mt-2" placeholder="Role you’re applying for" value={editorState.target_role || ''} onChange={(event) => setEditorState((current) => ({ ...current, target_role: event.target.value }))} />
                      </label>
                      <label className="text-sm font-semibold">Industry
                        <input className="input-field mt-2" placeholder="e.g. Technology" value={editorState.industry || ''} onChange={(event) => setEditorState((current) => ({ ...current, industry: event.target.value }))} />
                      </label>
                      <label className="text-sm font-semibold sm:col-span-2">Professional summary
                        <textarea className="input-field mt-2 min-h-[130px] resize-y" placeholder="In a few sentences, describe your strengths and what you bring to a team." value={editorState.resume_data.summary || ''} onChange={(event) => updateResumeData('summary', event.target.value)} />
                        <span className="mt-1 block text-xs font-normal text-[var(--text-muted)]">Tip: Include your experience, strongest skills, and the value you bring.</span>
                      </label>
                    </div>
                  </div>
                </>
              ) : null}

              {currentStep === 2 ? (
                <>
                  <div className="mb-7 flex flex-wrap items-start justify-between gap-4">
                    <div>
                      <p className="text-sm font-bold text-[var(--brand-blue)]">STEP 2 · YOUR JOURNEY</p>
                      <h2 className="mt-2 text-2xl font-extrabold sm:text-3xl">Where have you made a difference?</h2>
                      <p className="mt-2 text-[var(--text-secondary)]">Work, internships, volunteering, and personal projects all count.</p>
                    </div>
                    <button type="button" onClick={addExperience} className="btn-secondary"><Plus size={17} /> Add experience</button>
                  </div>
                  <div className="space-y-4">
                    {editorState.resume_data.work_experience.map((item, index) => (
                      <div key={`${item.company}-${index}`} className="rounded-2xl border border-[var(--border-soft)] bg-[var(--surface)] p-4 sm:p-5">
                        <div className="mb-4 flex items-center justify-between">
                          <h3 className="font-bold">Experience {index + 1}</h3>
                          {editorState.resume_data.work_experience.length > 1 ? <button type="button" onClick={() => removeExperience(index)} aria-label={`Remove experience ${index + 1}`} className="rounded-lg p-2 text-[var(--text-muted)] hover:bg-red-500/10 hover:text-red-500"><Trash2 size={17} /></button> : null}
                        </div>
                        <div className="grid gap-4 sm:grid-cols-2">
                          <label className="text-sm font-semibold">Job title<input className="input-field mt-2" placeholder="e.g. Marketing Intern" value={item.role || ''} onChange={(event) => updateExperience(index, 'role', event.target.value)} /></label>
                          <label className="text-sm font-semibold">Company / organization<input className="input-field mt-2" placeholder="Company name" value={item.company || ''} onChange={(event) => updateExperience(index, 'company', event.target.value)} /></label>
                          <label className="text-sm font-semibold">Location<input className="input-field mt-2" placeholder="City or remote" value={item.location || ''} onChange={(event) => updateExperience(index, 'location', event.target.value)} /></label>
                          <label className="text-sm font-semibold">When<input className="input-field mt-2" placeholder="e.g. Jun 2023 – Aug 2024" value={item.duration || ''} onChange={(event) => updateExperience(index, 'duration', event.target.value)} /></label>
                          <label className="text-sm font-semibold sm:col-span-2">What did you accomplish?
                            <textarea className="input-field mt-2 min-h-[120px] resize-y" placeholder={'One achievement per line. Start with action words, and add numbers where you can.\nExample: Improved page load time by 30%'} value={(item.achievements || []).join('\n')} onChange={(event) => updateExperience(index, 'achievements', event.target.value)} />
                          </label>
                        </div>
                      </div>
                    ))}
                  </div>
                  <button type="button" onClick={addExperience} className="mt-4 inline-flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-bold text-[var(--brand-blue)] hover:bg-[var(--brand-blue)]/10"><Plus size={17} /> Add another experience</button>
                </>
              ) : null}

              {currentStep === 3 ? (
                <>
                  <div className="mb-7 flex flex-wrap items-start justify-between gap-4">
                    <div>
                      <p className="text-sm font-bold text-[var(--brand-blue)]">STEP 3 · EDUCATION & MORE</p>
                      <h2 className="mt-2 text-2xl font-extrabold sm:text-3xl">Add the details that complete your story.</h2>
                      <p className="mt-2 text-[var(--text-secondary)]">Include your education, certifications, and languages if you’d like.</p>
                    </div>
                    <button type="button" onClick={addEducation} className="btn-secondary"><Plus size={17} /> Add education</button>
                  </div>
                  <div className="space-y-4">
                    {editorState.resume_data.education.map((item, index) => (
                      <div key={`${item.institution}-${index}`} className="rounded-2xl border border-[var(--border-soft)] bg-[var(--surface)] p-4 sm:p-5">
                        <div className="mb-4 flex items-center justify-between">
                          <h3 className="font-bold">Education {index + 1}</h3>
                          {editorState.resume_data.education.length > 1 ? <button type="button" onClick={() => removeEducation(index)} aria-label={`Remove education ${index + 1}`} className="rounded-lg p-2 text-[var(--text-muted)] hover:bg-red-500/10 hover:text-red-500"><Trash2 size={17} /></button> : null}
                        </div>
                        <div className="grid gap-4 sm:grid-cols-2">
                          <label className="text-sm font-semibold">Degree or qualification<input className="input-field mt-2" placeholder="e.g. BS Computer Science" value={item.degree || ''} onChange={(event) => updateEducation(index, 'degree', event.target.value)} /></label>
                          <label className="text-sm font-semibold">School / institution<input className="input-field mt-2" placeholder="Institution name" value={item.institution || ''} onChange={(event) => updateEducation(index, 'institution', event.target.value)} /></label>
                          <label className="text-sm font-semibold">Year<input className="input-field mt-2" placeholder="e.g. 2024" value={item.year || ''} onChange={(event) => updateEducation(index, 'year', event.target.value)} /></label>
                          <label className="text-sm font-semibold">Honors (optional)<input className="input-field mt-2" placeholder="GPA, honors, or award" value={item.gpa_or_honors || ''} onChange={(event) => updateEducation(index, 'gpa_or_honors', event.target.value)} /></label>
                        </div>
                      </div>
                    ))}
                  </div>
                  <div className="mt-6 grid gap-4 sm:grid-cols-2">
                    <label className="text-sm font-semibold">Languages
                      <textarea className="input-field mt-2 min-h-[90px] resize-y" placeholder="e.g. English, Urdu" value={(editorState.resume_data.languages || []).join(', ')} onChange={(event) => updateResumeData('languages', splitList(event.target.value))} />
                    </label>
                    <label className="text-sm font-semibold">Certifications
                      <textarea className="input-field mt-2 min-h-[90px] resize-y" placeholder="e.g. Google UX Design Certificate" value={(editorState.resume_data.certifications || []).join(', ')} onChange={(event) => updateResumeData('certifications', splitList(event.target.value))} />
                    </label>
                  </div>
                  <button type="button" onClick={addEducation} className="mt-4 inline-flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-bold text-[var(--brand-blue)] hover:bg-[var(--brand-blue)]/10"><Plus size={17} /> Add another education</button>
                </>
              ) : null}

              {currentStep === 4 ? (
                <>
                  <div className="mb-7">
                    <p className="text-sm font-bold text-[var(--brand-blue)]">STEP 4 · YOUR STRENGTHS</p>
                    <h2 className="mt-2 text-2xl font-extrabold sm:text-3xl">What are you great at?</h2>
                    <p className="mt-2 text-[var(--text-secondary)]">Add skills that match the role you want. Separate each skill with a comma.</p>
                  </div>
                  <div className="grid gap-5 md:grid-cols-2">
                    {[
                      ['hard_skills', 'Professional skills', 'e.g. Project management, Data analysis, UX research'],
                      ['tools_technologies', 'Tools & technology', 'e.g. Figma, Excel, React, Salesforce'],
                      ['soft_skills', 'People skills', 'e.g. Communication, Leadership, Collaboration'],
                    ].map(([field, label, placeholder]) => (
                      <label key={field} className="text-sm font-semibold">{label}
                        <textarea className="input-field mt-2 min-h-[130px] resize-y" placeholder={placeholder} value={(editorState.resume_data.skills[field] || []).join(', ')} onChange={(event) => updateSkills(field, event.target.value)} />
                      </label>
                    ))}
                  </div>
                  <div className="mt-6 rounded-2xl bg-[var(--brand-blue)]/8 p-4 text-sm leading-6 text-[var(--text-secondary)]">
                    <span className="font-bold text-[var(--text-primary)]">Quick tip:</span> Use skills mentioned in the job description when they genuinely match your experience.
                  </div>
                </>
              ) : null}

              {currentStep === 5 ? (
                <>
                  <div className="mb-7">
                    <p className="text-sm font-bold text-[var(--brand-blue)]">STEP 5 · THE FINISHING TOUCH</p>
                    <h2 className="mt-2 text-2xl font-extrabold sm:text-3xl">Choose your style. You’re almost there.</h2>
                    <p className="mt-2 text-[var(--text-secondary)]">Pick a template, save your work, and download when you’re ready.</p>
                  </div>
                  <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {templateCatalog.map((template) => (
                      <button key={template.id} type="button" onClick={() => updateMeta('recommended_template_id', template.id)} className={`rounded-2xl border p-4 text-left transition ${editorState.meta_data.recommended_template_id === template.id ? 'border-[var(--brand-blue)] bg-[var(--brand-blue)]/10 ring-2 ring-[var(--brand-blue)]/15' : 'border-[var(--border-soft)] bg-[var(--surface)] hover:border-[var(--brand-blue)]/50'}`}>
                        <div className={`mb-4 flex h-28 items-end justify-center rounded-xl p-3 ${template.accent}`}>
                          <div className="h-full w-16 rounded-t-md border border-black/10 bg-white p-2 shadow-sm">
                            <div className="h-2 w-7 rounded-full bg-blue-500/70" />
                            <div className="mt-2 h-1 w-full rounded-full bg-slate-200" />
                            <div className="mt-1 h-1 w-4/5 rounded-full bg-slate-200" />
                            <div className="mt-3 h-1 w-8 rounded-full bg-orange-400/70" />
                            <div className="mt-1 h-1 w-full rounded-full bg-slate-200" />
                          </div>
                        </div>
                        <span className="flex items-center justify-between gap-2 font-bold">{template.name}{editorState.meta_data.recommended_template_id === template.id ? <Check size={17} className="text-[var(--brand-blue)]" /> : null}</span>
                        <span className="mt-1 block text-xs leading-5 text-[var(--text-secondary)]">{template.bestFor}</span>
                      </button>
                    ))}
                  </div>

                  <div className="mt-6 grid gap-4 sm:grid-cols-2">
                    <label className="text-sm font-semibold">Experience level
                      <input className="input-field mt-2" value={editorState.experience_level || ''} onChange={(event) => setEditorState((current) => ({ ...current, experience_level: event.target.value }))} placeholder="e.g. Mid-level" />
                    </label>
                    <label className="text-sm font-semibold">ATS score forecast
                      <input className="input-field mt-2" value={editorState.meta_data.ats_score_forecast || ''} onChange={(event) => updateMeta('ats_score_forecast', event.target.value)} placeholder="Score" />
                    </label>
                  </div>

                  <div className="mt-6 rounded-2xl border border-[var(--border-soft)] bg-[var(--surface)] p-5">
                    <div className="flex items-center gap-3">
                      <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[var(--brand-green)]/12 text-[var(--brand-green)]"><Check size={22} /></div>
                      <div><h3 className="font-bold">Your resume is ready to review</h3><p className="mt-1 text-sm text-[var(--text-secondary)]">{editorState.resume_data.personal_info.full_name || 'Your name'} · {editorState.target_role || editorState.resume_data.personal_info.professional_title || 'Professional profile'}</p></div>
                    </div>
                    <div className="mt-4 grid gap-3 sm:grid-cols-3">
                      {[
                        ['Experience', editorState.resume_data.work_experience.length],
                        ['Education', editorState.resume_data.education.length],
                        ['Skills', editorState.resume_data.skills.hard_skills.length + editorState.resume_data.skills.soft_skills.length + editorState.resume_data.skills.tools_technologies.length],
                      ].map(([label, value]) => <div key={label} className="rounded-xl bg-[var(--surface-elevated)] p-3 text-center"><p className="text-xl font-extrabold">{value}</p><p className="text-xs text-[var(--text-secondary)]">{label} added</p></div>)}
                    </div>
                  </div>

                  {editorState.meta_data.ats_breakdown ? (
                    <div className="mt-5 rounded-2xl border border-[var(--border-soft)] p-5">
                      <div className="mb-4 flex items-center gap-2"><ScanSearch size={18} className="text-[var(--brand-blue)]" /><h3 className="font-bold">ATS readiness</h3></div>
                      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
                        {[['Keyword coverage', editorState.meta_data.ats_breakdown.keyword_coverage], ['Experience', editorState.meta_data.ats_breakdown.experience_strength], ['Structure', editorState.meta_data.ats_breakdown.structure_quality], ['Formatting', editorState.meta_data.ats_breakdown.formatting_readiness]].map(([label, value]) => <div key={label} className="rounded-xl bg-[var(--surface)] p-3"><p className="text-xs text-[var(--text-secondary)]">{label}</p><p className="mt-1 font-extrabold">{value}</p></div>)}
                      </div>
                    </div>
                  ) : null}

                  {gapAnalysis ? (
                    <div className="mt-5 rounded-2xl border border-[var(--border-soft)] p-5">
                      <h3 className="font-bold">Improvements from your uploaded resume</h3>
                      <div className="mt-3 grid gap-3 sm:grid-cols-3">
                        {[['Current skills', gapAnalysis.current_skills], ['Recommended skills', gapAnalysis.required_skills], ['Skills to develop', gapAnalysis.skill_gaps]].map(([label, items]) => <div key={label} className="rounded-xl bg-[var(--surface)] p-3"><p className="text-xs font-bold text-[var(--text-secondary)]">{label}</p><p className="mt-2 text-sm">{(items || []).join(', ') || 'None detected'}</p></div>)}
                      </div>
                    </div>
                  ) : null}

                  <div className="mt-6 flex flex-wrap gap-3">
                    <button type="button" onClick={handleSave} disabled={saving} className="btn-primary"><Save size={17} /> {saving ? 'Saving...' : 'Save resume'}</button>
                    <button type="button" onClick={() => handleDownloadResume('pdf')} className="btn-secondary"><Download size={17} /> Download PDF</button>
                    <button type="button" onClick={() => handleDownloadResume('docx')} className="btn-secondary"><FileText size={17} /> Download DOCX</button>
                    <button type="button" onClick={handlePrintResume} className="btn-secondary"><Printer size={17} /> Print</button>
                  </div>
                </>
              ) : null}

              <div className="mt-8 flex flex-col-reverse justify-between gap-3 border-t border-[var(--border-soft)] pt-5 sm:flex-row">
                <button type="button" disabled={currentStep === 1} onClick={() => setCurrentStep((step) => Math.max(1, step - 1))} className="btn-secondary disabled:cursor-not-allowed disabled:opacity-40">
                  <ArrowLeft size={17} /> Previous
                </button>
                {currentStep < steps.length ? (
                  <button type="button" onClick={() => setCurrentStep((step) => Math.min(steps.length, step + 1))} className="btn-primary">
                    {currentStep === steps.length - 1 ? 'Review my resume' : 'Save & continue'} <ArrowRight size={17} />
                  </button>
                ) : (
                  <button type="button" onClick={() => setCurrentStep(1)} className="btn-secondary">Back to the beginning</button>
                )}
              </div>
            </SectionCard>
          </motion.div>
        </div>
      )}
      {photoToCrop ? (
        <ImageCropModal
          file={photoToCrop}
          aspectRatio={4 / 5}
          outputWidth={800}
          outputHeight={1000}
          title="Edit resume photo"
          onCancel={() => setPhotoToCrop(null)}
          onApply={handleApplyPhotoCrop}
        />
      ) : null}
    </PageContainer>
  )
}

const normalizeResume = (resume) => ({
  ...resume,
  meta_data: {
    recommended_template_id: 'TEMPL_GLOBAL_PRO',
    ats_score_forecast: '75',
    image_processing_directive: null,
    ...(resume.meta_data || {}),
  },
  resume_data: {
    ...emptyResumeData,
    ...(resume.resume_data || {}),
    personal_info: {
      ...emptyResumeData.personal_info,
      ...(resume.resume_data?.personal_info || {}),
    },
    skills: {
      ...emptyResumeData.skills,
      ...(resume.resume_data?.skills || {}),
    },
    work_experience: resume.resume_data?.work_experience?.length ? resume.resume_data.work_experience : [{
      company: '',
      role: '',
      location: '',
      duration: '',
      achievements: [],
    }],
    education: resume.resume_data?.education?.length ? resume.resume_data.education : [{
      degree: '',
      institution: '',
      year: '',
      gpa_or_honors: '',
    }],
  },
})

const splitList = (value) => value.split(',').map((item) => item.trim()).filter(Boolean)
const splitLines = (value) => value.split('\n').map((item) => item.trim()).filter(Boolean)
const escapeHtml = (value) => String(value)
  .replaceAll('&', '&amp;')
  .replaceAll('<', '&lt;')
  .replaceAll('>', '&gt;')
  .replaceAll('"', '&quot;')
export default ResumeBuilderPage
