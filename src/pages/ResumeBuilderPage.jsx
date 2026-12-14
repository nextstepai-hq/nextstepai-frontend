import { useEffect, useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import { ArrowLeft, ArrowRight, Award, Briefcase, Check, CheckCircle2, Download, FileText, GraduationCap, ImagePlus, Lightbulb, Plus, Printer, Save, ScanSearch, Sparkles, Trash2, UploadCloud, UserRound, Wand2, X } from 'lucide-react'
import toast from 'react-hot-toast'
import { PageContainer, SectionCard, LoadingScreen } from '../components/AppShell'
import ImageCropModal from '../components/ImageCropModal'
import { useDocumentMeta } from '../hooks/useDocumentMeta'
import { resumeAPI } from '../services/api'
import { resolveMediaUrl } from '../services/mediaUrl'
import BrandLockup from '../components/BrandLockup'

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
    website_url: '',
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
  const [maxUnlockedStep, setMaxUnlockedStep] = useState(1)
  const [completedSteps, setCompletedSteps] = useState({})
  const [stepError, setStepError] = useState('')
  const [savedSnapshot, setSavedSnapshot] = useState('')
  const [lastSavedAt, setLastSavedAt] = useState(null)
  const [isFinished, setIsFinished] = useState(false)
  const [newSkill, setNewSkill] = useState({ hard_skills: '', soft_skills: '', tools_technologies: '' })
  const [newLanguage, setNewLanguage] = useState('')
  const [newCertification, setNewCertification] = useState('')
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
        const normalized = normalizeResume(list[0])
        setSelectedResumeId(list[0].id)
        setEditorState(normalized)
        setSavedSnapshot(JSON.stringify(normalized))
        setCurrentStep(1)
        setMaxUnlockedStep(getMaxUnlockedStep(normalized))
        setCompletedSteps({})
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
      setMaxUnlockedStep(1)
      setCompletedSteps({})
      setSavedSnapshot(JSON.stringify(normalized))
      setLastSavedAt(new Date())
      setIsFinished(false)
      toast.success('Resume generated successfully')
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to generate resume')
    } finally {
      setGenerating(false)
    }
  }

  const handleSave = async () => {
    if (!selectedResumeId || !editorState) return false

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
      setSavedSnapshot(JSON.stringify(normalized))
      setLastSavedAt(new Date())
      toast.success('Resume updated')
      return true
    } catch (error) {
      toast.error('Failed to save resume')
      return false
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
      const normalized = normalizeResume(createdResume)
      setEditorState(normalized)
      setCurrentStep(1)
      setMaxUnlockedStep(1)
      setCompletedSteps({})
      setSavedSnapshot(JSON.stringify(normalized))
      setLastSavedAt(new Date())
      setIsFinished(false)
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
    if (hasUnsavedChanges && !(await handleSave())) return
    const formData = new FormData()
    formData.append('image', new File([blob], 'resume-photo.jpg', { type: 'image/jpeg' }))
    setUploadingPhoto(true)

    try {
      const { data } = await resumeAPI.uploadPhoto(selectedResumeId, formData)
      const normalized = normalizeResume(data)
      setResumes((current) => current.map((item) => (item.id === data.id ? data : item)))
      setEditorState(normalized)
      setSavedSnapshot(JSON.stringify(normalized))
      setLastSavedAt(new Date())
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
        <p style="margin:0 0 8px;color:#555;">${escapeHtml([item.employment_type, item.location, item.duration].filter(Boolean).join(' | '))}</p>
        <ul style="margin:0;padding-left:18px;">${(item.achievements || []).map((point) => `<li style="margin-bottom:6px;">${escapeHtml(point)}</li>`).join('')}</ul>
      </section>
    `).join('')

    const education = (data.education || []).map((item) => `
      <section style="margin-bottom:14px;">
        <h3 style="margin:0 0 6px;font-size:16px;">${escapeHtml(item.degree || '')}</h3>
        <p style="margin:0;color:#555;">${escapeHtml([item.institution, item.field_of_study, [item.start_date, item.graduation_date].filter(Boolean).join(' – ') || item.year, item.gpa_or_honors].filter(Boolean).join(' | '))}</p>
        ${item.description ? `<p style="margin:6px 0 0;color:#555;">${escapeHtml(item.description)}</p>` : ''}
      </section>
    `).join('')
    const additionalSections = [
      ['Languages', data.languages || []],
      ['Certifications', data.certifications || []],
    ].filter(([, items]) => items.length).map(([title, items]) => `
      <div class="section">
        <h2 style="font-size:20px;">${escapeHtml(title)}</h2>
        <p style="margin-top:10px;">${items.map((item) => escapeHtml(item)).join(' · ')}</p>
      </div>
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
            <p class="muted" style="margin-top:8px;">${escapeHtml([personal.email, personal.phone, personal.linkedin_url, personal.website_url].filter(Boolean).join(' | '))}</p>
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
        ${additionalSections}
      </body>
      </html>
    `)
    popup.document.close()
    popup.focus()
  }

  const handleDownloadResume = async (format) => {
    if (!selectedResumeId) return

    try {
      if (hasUnsavedChanges && !(await handleSave())) return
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
    setIsFinished(false)
    setEditorState((current) => ({
      ...current,
      meta_data: {
        ...current.meta_data,
        [field]: value,
      },
    }))
  }

  const updatePersonal = (field, value) => {
    setIsFinished(false)
    setCompletedSteps((current) => ({ ...current, 1: false }))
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
    setIsFinished(false)
    const changedStep = field === 'work_experience' ? 2 : field === 'education' || field === 'languages' || field === 'certifications' ? 3 : field === 'skills' ? 4 : field === 'summary' ? 1 : null
    if (changedStep) setCompletedSteps((current) => ({ ...current, [changedStep]: false }))
    setEditorState((current) => ({
      ...current,
      resume_data: {
        ...current.resume_data,
        [field]: value,
      },
    }))
  }

  const updateExperience = (index, field, value) => {
    setIsFinished(false)
    setCompletedSteps((current) => ({ ...current, 2: false }))
    setEditorState((current) => {
      const next = [...current.resume_data.work_experience]
      const updated = {
        ...next[index],
        [field]: field === 'achievements' ? splitLines(value) : value,
      }
      if (field === 'currently_working' && value) updated.end_date = ''
      if (['start_date', 'end_date', 'currently_working'].includes(field) && (updated.start_date || updated.end_date || updated.currently_working)) {
        updated.duration = formatEmploymentPeriod(updated)
      }
      next[index] = updated
      return {
        ...current,
        resume_data: { ...current.resume_data, work_experience: next },
      }
    })
  }

  const updateEducation = (index, field, value) => {
    setIsFinished(false)
    setCompletedSteps((current) => ({ ...current, 3: false }))
    setEditorState((current) => {
      const next = [...current.resume_data.education]
      next[index] = { ...next[index], [field]: value }
      if (field === 'graduation_date' && value) next[index].year = value.slice(0, 4)
      return {
        ...current,
        resume_data: { ...current.resume_data, education: next },
      }
    })
  }

  const addExperience = () => {
    updateResumeData('work_experience', [
      ...editorState.resume_data.work_experience,
      { company: '', role: '', employment_type: '', location: '', start_date: '', end_date: '', currently_working: false, duration: '', achievements: [] },
    ])
  }

  const removeExperience = (index) => {
    updateResumeData('work_experience', editorState.resume_data.work_experience.filter((_, itemIndex) => itemIndex !== index))
  }

  const addEducation = () => {
    updateResumeData('education', [
      ...editorState.resume_data.education,
      { degree: '', institution: '', field_of_study: '', start_date: '', graduation_date: '', description: '', year: '', gpa_or_honors: '' },
    ])
  }

  const removeEducation = (index) => {
    updateResumeData('education', editorState.resume_data.education.filter((_, itemIndex) => itemIndex !== index))
  }

  const openResume = (resume) => {
    const normalized = normalizeResume(resume)
    setSelectedResumeId(resume.id)
    setEditorState(normalized)
    setSavedSnapshot(JSON.stringify(normalized))
    setCurrentStep(1)
    setMaxUnlockedStep(getMaxUnlockedStep(normalized))
    setCompletedSteps({})
    setIsFinished(false)
    setBuilderView('home')
  }

  const startNewResume = () => {
    setEditorState(null)
    setSelectedResumeId(null)
    setGapAnalysis(null)
    setForm({ prompt: '', target_role: '', industry: '', experience_level: '', raw_input: '' })
    setExistingResumeFile(null)
    setSavedSnapshot('')
    setLastSavedAt(null)
    setCurrentStep(1)
    setMaxUnlockedStep(1)
    setCompletedSteps({})
    setStepError('')
    setIsFinished(false)
    setBuilderView('experience')
  }

  const isStepComplete = (step) => completedSteps[step] || getResumeCompletion(editorState)[step]

  const continueToNextStep = (skip = false) => {
    if (!skip && currentStep === 1) {
      const personal = editorState.resume_data.personal_info
      if (!String(personal.full_name || '').trim()) {
        setStepError('Please add your full name to continue.')
        return
      }
      if (!isValidEmail(personal.email)) {
        setStepError('Please enter a valid email address to continue.')
        return
      }
    }

    setStepError('')
    setCompletedSteps((current) => ({ ...current, [currentStep]: skip }))
    setMaxUnlockedStep((current) => Math.max(current, currentStep + 1))
    setCurrentStep((current) => Math.min(5, current + 1))
  }

  const finishResume = async () => {
    const saved = await handleSave()
    if (saved) setIsFinished(true)
  }

  const addSkill = (field, value = newSkill[field]) => {
    const skill = value.trim()
    if (!skill) return
    const currentSkills = editorState.resume_data.skills[field] || []
    if (currentSkills.some((item) => String(item).toLowerCase() === skill.toLowerCase())) {
      setNewSkill((current) => ({ ...current, [field]: '' }))
      return
    }
    setIsFinished(false)
    setCompletedSteps((current) => ({ ...current, 4: false }))
    setEditorState((current) => ({
      ...current,
      resume_data: {
        ...current.resume_data,
        skills: {
          ...current.resume_data.skills,
          [field]: [...(current.resume_data.skills[field] || []), skill],
        },
      },
    }))
    setNewSkill((current) => ({ ...current, [field]: '' }))
  }

  const removeSkill = (field, skill) => {
    updateResumeData('skills', {
      ...editorState.resume_data.skills,
      [field]: editorState.resume_data.skills[field].filter((item) => item !== skill),
    })
  }

  const addListItem = (field, value, setValue) => {
    const item = value.trim()
    if (!item) return
    const currentItems = editorState.resume_data[field] || []
    if (!currentItems.some((existing) => String(existing).toLowerCase() === item.toLowerCase())) {
      updateResumeData(field, [...currentItems, item])
    }
    setValue('')
  }

  const removeListItem = (field, index) => {
    updateResumeData(field, editorState.resume_data[field].filter((_, itemIndex) => itemIndex !== index))
  }

  const showMyResumes = async () => {
    if (hasUnsavedChanges && !(await handleSave())) return
    setEditorState(null)
    setBuilderView('home')
  }

  const beginNewResume = async () => {
    if (hasUnsavedChanges && !(await handleSave())) return
    startNewResume()
  }

  if (loading) {
    return <LoadingScreen label="Loading resume builder..." />
  }

  const steps = [
    { number: 1, label: 'About You', icon: UserRound, hint: 'Contact details and professional summary' },
    { number: 2, label: 'Work Experience', icon: Briefcase, hint: 'Work history and achievements' },
    { number: 3, label: 'Education', icon: GraduationCap, hint: 'Education, languages, and certifications' },
    { number: 4, label: 'Skills', icon: Sparkles, hint: 'Skills that fit your next role' },
    { number: 5, label: 'Review & Finish', icon: Award, hint: 'Review your resume and choose a template' },
  ]
  const experienceLevels = ['No experience', 'Entry-level', 'Mid-level', 'Senior']
  const hasUnsavedChanges = Boolean(editorState && JSON.stringify(editorState) !== savedSnapshot)
  const currentStepInfo = steps[currentStep - 1]
  const atsReadiness = getAtsReadiness(editorState)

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
                <Sparkles size={18} /> Create with AI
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
                        Create my resume with AI <ArrowRight size={17} />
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
        <div className="mx-auto max-w-[1440px]">
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
              <span className={`inline-flex items-center gap-2 rounded-full px-3 py-2 text-sm font-semibold ${hasUnsavedChanges ? 'bg-[var(--brand-orange)]/10 text-[var(--brand-orange)]' : 'bg-[var(--brand-green)]/10 text-[var(--brand-green)]'}`}>
                {hasUnsavedChanges ? <span className="h-2 w-2 rounded-full bg-current" /> : <CheckCircle2 size={16} />}
                {hasUnsavedChanges ? 'Unsaved changes' : lastSavedAt ? `Saved at ${lastSavedAt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}` : 'All changes saved'}
              </span>
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={beginNewResume} className="btn-secondary"><Sparkles size={16} /> Create with AI</button>
              <button type="button" onClick={showMyResumes} className="btn-secondary">My resumes</button>
              <button type="button" onClick={handleSave} disabled={saving || !hasUnsavedChanges} className="btn-primary disabled:cursor-not-allowed disabled:opacity-50"><Save size={16} /> {saving ? 'Saving...' : 'Save progress'}</button>
            </div>
          </div>

          <div className="grid items-start gap-6 lg:grid-cols-[260px_minmax(0,1fr)] lg:gap-8">
            <aside className="hidden lg:block">
              <SectionCard className="sticky top-24 p-5">
                <BrandLockup className="mb-6" logoClassName="h-9 w-auto object-contain" textClassName="text-base" />
                <p className="text-xs font-bold uppercase tracking-[0.16em] text-[var(--text-muted)]">Resume builder</p>
                <h2 className="mt-2 text-xl font-extrabold">Build your resume</h2>
                <nav aria-label="Resume sections" className="mt-6 space-y-2">
                  {steps.map(({ number, label, icon: Icon }) => {
                    const complete = isStepComplete(number)
                    const locked = number > maxUnlockedStep
                    return (
                      <button key={number} type="button" disabled={locked} onClick={() => { setCurrentStep(number); setStepError('') }} aria-current={currentStep === number ? 'step' : undefined} className={`flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left transition ${currentStep === number ? 'bg-[var(--brand-blue)]/10 text-[var(--brand-blue)]' : locked ? 'cursor-not-allowed text-[var(--text-muted)] opacity-50' : 'text-[var(--text-secondary)] hover:bg-[var(--surface)] hover:text-[var(--text-primary)]'}`}>
                        <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full border text-sm font-bold ${currentStep === number ? 'border-[var(--brand-blue)] bg-[var(--brand-blue)] text-white' : complete ? 'border-[var(--brand-green)] bg-[var(--brand-green)]/10 text-[var(--brand-green)]' : 'border-[var(--border-soft)]'}`}>
                          {complete ? <Check size={16} /> : locked ? number : <Icon size={16} />}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm font-bold">{label}</span>
                          <span className="mt-0.5 block truncate text-[11px] text-[var(--text-muted)]">{complete ? 'Completed' : locked ? 'Complete previous steps' : `Step ${number}`}</span>
                        </span>
                      </button>
                    )
                  })}
                </nav>
                <div className="mt-6 rounded-xl bg-[var(--surface)] p-3">
                  <p className="text-xs font-semibold text-[var(--text-secondary)]">Your progress</p>
                  <div className="mt-2 h-2 overflow-hidden rounded-full bg-[var(--surface-strong)]">
                    <div className="h-full rounded-full bg-[var(--brand-blue)] transition-all" style={{ width: `${(currentStep / steps.length) * 100}%` }} />
                  </div>
                  <p className="mt-2 text-xs font-bold text-[var(--text-primary)]">Step {currentStep} of {steps.length} · {Math.round((currentStep / steps.length) * 100)}%</p>
                </div>
              </SectionCard>
            </aside>

            <main className="min-w-0">
              <div className="mb-5">
                <div className="flex flex-wrap items-end justify-between gap-3">
                  <div>
                    <p className="text-sm font-bold text-[var(--brand-blue)]">STEP {currentStep} OF {steps.length}</p>
                    <h1 className="mt-1 text-3xl font-extrabold tracking-tight sm:text-4xl">{currentStepInfo.label}</h1>
                    <p className="mt-2 text-[var(--text-secondary)]">{currentStepInfo.hint}</p>
                  </div>
                  <span className="rounded-full bg-[var(--brand-blue)]/10 px-3 py-2 text-sm font-bold text-[var(--brand-blue)] lg:hidden">{Math.round((currentStep / steps.length) * 100)}% complete</span>
                </div>
              </div>

              <div className="mb-5 rounded-2xl border border-[var(--border-soft)] bg-[var(--surface-elevated)] p-3 lg:hidden">
                <div className="mb-3 flex items-center justify-between text-xs font-semibold text-[var(--text-secondary)]">
                  <span>{currentStepInfo.label}</span><span>{currentStep} / {steps.length}</span>
                </div>
                <div className="flex gap-2">
                  {steps.map(({ number, label }) => (
                    <button key={number} type="button" disabled={number > maxUnlockedStep} onClick={() => { setCurrentStep(number); setStepError('') }} aria-label={`Step ${number}: ${label}`} aria-current={currentStep === number ? 'step' : undefined} className={`h-2 flex-1 rounded-full transition ${number <= currentStep ? 'bg-[var(--brand-blue)]' : 'bg-[var(--surface-strong)]'} disabled:cursor-not-allowed`} />
                  ))}
                </div>
              </div>

              {isFinished ? (
                <SectionCard className="py-12 text-center sm:py-16">
                  <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[var(--brand-green)]/12 text-[var(--brand-green)]"><CheckCircle2 size={34} /></div>
                  <p className="mt-5 text-sm font-bold uppercase tracking-[0.16em] text-[var(--brand-green)]">All done</p>
                  <h2 className="mt-2 text-3xl font-extrabold">Your resume is ready to go.</h2>
                  <p className="mx-auto mt-3 max-w-xl leading-7 text-[var(--text-secondary)]">Your progress is saved. Download a copy now, or come back to make changes whenever you need.</p>
                  <div className="mt-7 flex flex-wrap justify-center gap-3">
                    <button type="button" onClick={() => handleDownloadResume('pdf')} className="btn-primary"><Download size={17} /> Download PDF</button>
                    <button type="button" onClick={() => handleDownloadResume('docx')} className="btn-secondary"><FileText size={17} /> Download DOCX</button>
                    <button type="button" onClick={() => setIsFinished(false)} className="btn-secondary">Edit resume</button>
                  </div>
                </SectionCard>
              ) : (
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
                        ['professional_title', 'Professional title (optional)', 'e.g. UX Designer'],
                        ['email', 'Email address', 'you@example.com'],
                        ['phone', 'Phone number (optional)', '+1 555 0100'],
                        ['location', 'City / country (optional)', 'Lahore, Pakistan'],
                        ['linkedin_url', 'LinkedIn profile (optional)', 'linkedin.com/in/you'],
                        ['website_url', 'Portfolio / website (optional)', 'yourportfolio.com'],
                      ].map(([field, label, placeholder]) => (
                        <label key={field} className="text-sm font-semibold">
                          {label}{['full_name', 'email'].includes(field) ? <span className="ml-1 text-red-500">*</span> : null}
                          <input aria-required={['full_name', 'email'].includes(field)} className="input-field mt-2" placeholder={placeholder} value={editorState.resume_data.personal_info[field] || ''} onChange={(event) => updatePersonal(field, event.target.value)} />
                        </label>
                      ))}
                      <label className="text-sm font-semibold">Target role (optional)
                        <input className="input-field mt-2" placeholder="Role you’re applying for" value={editorState.target_role || ''} onChange={(event) => { setIsFinished(false); setEditorState((current) => ({ ...current, target_role: event.target.value })) }} />
                      </label>
                      <label className="text-sm font-semibold">Industry (optional)
                        <input className="input-field mt-2" placeholder="e.g. Technology" value={editorState.industry || ''} onChange={(event) => { setIsFinished(false); setEditorState((current) => ({ ...current, industry: event.target.value })) }} />
                      </label>
                      <label className="text-sm font-semibold">Experience level (optional)
                        <select className="input-field mt-2" value={editorState.experience_level || ''} onChange={(event) => { setIsFinished(false); setEditorState((current) => ({ ...current, experience_level: event.target.value })) }}>
                          <option value="">Select experience level (optional)</option>
                          {experienceLevels.map((level) => <option key={level} value={level}>{level}</option>)}
                        </select>
                      </label>
                      <label className="text-sm font-semibold sm:col-span-2">Professional summary (optional)
                        <textarea className="input-field mt-2 min-h-[130px] resize-y" placeholder="In a few sentences, describe your strengths and what you bring to a team." value={editorState.resume_data.summary || ''} onChange={(event) => updateResumeData('summary', event.target.value)} />
                        <span className="mt-1 block text-xs font-normal text-[var(--text-muted)]">Tip: Include your experience, strongest skills, and the value you bring. If you started with an AI draft, make sure the final wording sounds like you.</span>
                      </label>
                      <details className="rounded-xl border border-[var(--border-soft)] bg-[var(--surface)] p-4 sm:col-span-2">
                        <summary className="cursor-pointer text-sm font-semibold text-[var(--text-secondary)]">Advanced photo processing instructions (optional)</summary>
                        <textarea className="input-field mt-3 min-h-[80px] resize-y" placeholder="Optional instructions for processing your profile photo" value={editorState.meta_data.image_processing_directive || ''} onChange={(event) => updateMeta('image_processing_directive', event.target.value)} />
                      </details>
                    </div>
                  </div>
                  {stepError ? <p role="alert" className="mt-5 rounded-xl bg-red-500/10 px-4 py-3 text-sm font-semibold text-red-600">{stepError}</p> : null}
                </>
              ) : null}

              {currentStep === 2 ? (
                <>
                  <div className="mb-7 flex flex-wrap items-start justify-between gap-4">
                    <div>
                      <p className="text-sm font-bold text-[var(--brand-blue)]">STEP 2 · YOUR JOURNEY</p>
                      <h2 className="mt-2 text-2xl font-extrabold sm:text-3xl">Where have you made a difference?</h2>
                      <p className="mt-2 text-[var(--text-secondary)]">Work, internships, volunteering, and personal projects all count. Edit any AI-generated draft to match your real experience.</p>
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
                          <label className="text-sm font-semibold">Employment type
                            <select className="input-field mt-2" value={item.employment_type || ''} onChange={(event) => updateExperience(index, 'employment_type', event.target.value)}>
                              <option value="">Select type (optional)</option>
                              <option value="Full-time">Full-time</option>
                              <option value="Part-time">Part-time</option>
                              <option value="Contract">Contract</option>
                              <option value="Internship">Internship</option>
                              <option value="Freelance">Freelance</option>
                              <option value="Volunteer">Volunteer</option>
                            </select>
                          </label>
                          <label className="text-sm font-semibold">Location<input className="input-field mt-2" placeholder="City or remote" value={item.location || ''} onChange={(event) => updateExperience(index, 'location', event.target.value)} /></label>
                          <label className="text-sm font-semibold">Start date<input type="month" className="input-field mt-2" value={item.start_date || ''} onChange={(event) => updateExperience(index, 'start_date', event.target.value)} /></label>
                          <label className="text-sm font-semibold">End date<input type="month" className="input-field mt-2" value={item.end_date || ''} disabled={item.currently_working} onChange={(event) => updateExperience(index, 'end_date', event.target.value)} /></label>
                          <label className="flex items-center gap-3 rounded-xl bg-[var(--surface-elevated)] px-4 py-3 text-sm font-semibold sm:col-span-2">
                            <input type="checkbox" className="h-4 w-4 accent-[var(--brand-blue)]" checked={Boolean(item.currently_working)} onChange={(event) => updateExperience(index, 'currently_working', event.target.checked)} />
                            I currently work here
                          </label>
                          {!item.start_date && !item.end_date && item.duration ? <p className="text-xs text-[var(--text-muted)] sm:col-span-2">Saved resume period: {item.duration}</p> : null}
                          <label className="text-sm font-semibold sm:col-span-2">What did you accomplish?
                            <textarea className="input-field mt-2 min-h-[120px] resize-y" placeholder={'One achievement per line. Start with action words, and add numbers where you can.\nExample: Improved page load time by 30%'} value={(item.achievements || []).join('\n')} onChange={(event) => updateExperience(index, 'achievements', event.target.value)} />
                          </label>
                        </div>
                      </div>
                    ))}
                  </div>
                  <button type="button" onClick={addExperience} className="mt-4 inline-flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-bold text-[var(--brand-blue)] hover:bg-[var(--brand-blue)]/10"><Plus size={17} /> Add another experience</button>
                  <div className="mt-6 flex items-start gap-3 rounded-2xl bg-[var(--brand-blue)]/8 p-4">
                    <Lightbulb size={19} className="mt-0.5 shrink-0 text-[var(--brand-blue)]" />
                    <p className="text-sm leading-6 text-[var(--text-secondary)]"><span className="font-bold text-[var(--text-primary)]">Achievement tip:</span> Describe what you did and the result. For example, “Automated weekly reports, saving the team 5 hours each week.” AI-generated experience details can be edited directly here.</p>
                  </div>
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
                          <label className="text-sm font-semibold">Field of study<input className="input-field mt-2" placeholder="e.g. Computer Science" value={item.field_of_study || ''} onChange={(event) => updateEducation(index, 'field_of_study', event.target.value)} /></label>
                          <label className="text-sm font-semibold">Start date<input type="month" className="input-field mt-2" value={item.start_date || ''} onChange={(event) => updateEducation(index, 'start_date', event.target.value)} /></label>
                          <label className="text-sm font-semibold">Graduation date<input type="month" className="input-field mt-2" value={item.graduation_date || ''} onChange={(event) => updateEducation(index, 'graduation_date', event.target.value)} /></label>
                          {!item.graduation_date && item.year ? <p className="text-xs text-[var(--text-muted)]">Previously saved graduation year: {item.year}</p> : null}
                          <label className="text-sm font-semibold">Honors (optional)<input className="input-field mt-2" placeholder="GPA, honors, or award" value={item.gpa_or_honors || ''} onChange={(event) => updateEducation(index, 'gpa_or_honors', event.target.value)} /></label>
                          <label className="text-sm font-semibold sm:col-span-2">Description (optional)
                            <textarea className="input-field mt-2 min-h-[90px] resize-y" placeholder="Relevant coursework, projects, or achievements" value={item.description || ''} onChange={(event) => updateEducation(index, 'description', event.target.value)} />
                          </label>
                        </div>
                      </div>
                    ))}
                  </div>
                  <button type="button" onClick={addEducation} className="mt-4 inline-flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-bold text-[var(--brand-blue)] hover:bg-[var(--brand-blue)]/10"><Plus size={17} /> Add another education</button>

                  <div className="mt-7 grid gap-5 lg:grid-cols-2">
                    <section className="rounded-2xl border border-[var(--border-soft)] bg-[var(--surface)] p-4 sm:p-5">
                      <div className="mb-4 flex items-center gap-3"><div className="rounded-xl bg-[var(--brand-blue)]/10 p-2 text-[var(--brand-blue)]"><UserRound size={18} /></div><div><h3 className="font-bold">Languages</h3><p className="text-xs text-[var(--text-secondary)]">Add each language separately.</p></div></div>
                      <div className="flex flex-wrap gap-2">
                        {(editorState.resume_data.languages || []).map((language, index) => <span key={`${language}-${index}`} className="inline-flex items-center gap-2 rounded-full bg-[var(--brand-blue)]/10 px-3 py-2 text-sm font-semibold">{language}<button type="button" aria-label={`Remove ${language}`} onClick={() => removeListItem('languages', index)} className="text-[var(--text-secondary)] hover:text-red-500"><X size={14} /></button></span>)}
                      </div>
                      <div className="mt-4 flex gap-2">
                        <input className="input-field min-w-0" placeholder="e.g. English — Fluent" value={newLanguage} onChange={(event) => setNewLanguage(event.target.value)} onKeyDown={(event) => { if (event.key === 'Enter') { event.preventDefault(); addListItem('languages', newLanguage, setNewLanguage) } }} />
                        <button type="button" onClick={() => addListItem('languages', newLanguage, setNewLanguage)} className="btn-secondary shrink-0 px-4"><Plus size={17} /><span className="sr-only">Add language</span></button>
                      </div>
                    </section>

                    <section className="rounded-2xl border border-[var(--border-soft)] bg-[var(--surface)] p-4 sm:p-5">
                      <div className="mb-4 flex items-center gap-3"><div className="rounded-xl bg-[var(--brand-orange)]/12 p-2 text-[var(--brand-orange)]"><Award size={18} /></div><div><h3 className="font-bold">Certifications</h3><p className="text-xs text-[var(--text-secondary)]">Include relevant courses and credentials.</p></div></div>
                      <div className="flex flex-wrap gap-2">
                        {(editorState.resume_data.certifications || []).map((certification, index) => <span key={`${certification}-${index}`} className="inline-flex items-center gap-2 rounded-full bg-[var(--brand-orange)]/10 px-3 py-2 text-sm font-semibold">{certification}<button type="button" aria-label={`Remove ${certification}`} onClick={() => removeListItem('certifications', index)} className="text-[var(--text-secondary)] hover:text-red-500"><X size={14} /></button></span>)}
                      </div>
                      <div className="mt-4 flex gap-2">
                        <input className="input-field min-w-0" placeholder="e.g. Google UX Design Certificate" value={newCertification} onChange={(event) => setNewCertification(event.target.value)} onKeyDown={(event) => { if (event.key === 'Enter') { event.preventDefault(); addListItem('certifications', newCertification, setNewCertification) } }} />
                        <button type="button" onClick={() => addListItem('certifications', newCertification, setNewCertification)} className="btn-secondary shrink-0 px-4"><Plus size={17} /><span className="sr-only">Add certification</span></button>
                      </div>
                    </section>
                  </div>
                </>
              ) : null}

              {currentStep === 4 ? (
                <>
                  <div className="mb-7">
                    <p className="text-sm font-bold text-[var(--brand-blue)]">STEP 4 · YOUR STRENGTHS</p>
                    <h2 className="mt-2 text-2xl font-extrabold sm:text-3xl">What are you great at?</h2>
                    <p className="mt-2 text-[var(--text-secondary)]">Add skills that match the role you want. Add each as a tag, then remove anything that doesn’t fit.</p>
                  </div>
                  <div className="space-y-5">
                    {[
                      { field: 'hard_skills', label: 'Technical skills', placeholder: 'e.g. Data analysis, UX research, Project management', tone: 'blue' },
                      { field: 'soft_skills', label: 'Soft skills', placeholder: 'e.g. Communication, Leadership, Collaboration', tone: 'green' },
                      { field: 'tools_technologies', label: 'Industry-specific skills & tools', placeholder: 'e.g. Figma, Excel, React, Salesforce', tone: 'orange' },
                    ].map(({ field, label, placeholder, tone }) => (
                      <section key={field} className="rounded-2xl border border-[var(--border-soft)] bg-[var(--surface)] p-4 sm:p-5">
                        <div className="mb-3">
                          <h3 className="font-bold">{label}</h3>
                          <p className="mt-1 text-xs text-[var(--text-secondary)]">Type a skill and press Enter or Add.</p>
                        </div>
                        <div className="flex flex-wrap gap-2">
                          {(editorState.resume_data.skills[field] || []).map((skill) => (
                            <span key={skill} className={`inline-flex items-center gap-2 rounded-full px-3 py-2 text-sm font-semibold ${tone === 'blue' ? 'bg-[var(--brand-blue)]/10' : tone === 'green' ? 'bg-[var(--brand-green)]/12' : 'bg-[var(--brand-orange)]/10'}`}>
                              {skill}
                              <button type="button" onClick={() => removeSkill(field, skill)} aria-label={`Remove ${skill}`} className="text-[var(--text-secondary)] hover:text-red-500"><X size={14} /></button>
                            </span>
                          ))}
                          {(editorState.resume_data.skills[field] || []).length === 0 ? <p className="text-sm text-[var(--text-muted)]">No skills added yet.</p> : null}
                        </div>
                        <div className="mt-4 flex gap-2">
                          <input className="input-field min-w-0" placeholder={placeholder} value={newSkill[field]} onChange={(event) => setNewSkill((current) => ({ ...current, [field]: event.target.value }))} onKeyDown={(event) => { if (event.key === 'Enter') { event.preventDefault(); addSkill(field) } }} />
                          <button type="button" onClick={() => addSkill(field)} className="btn-secondary shrink-0 px-4"><Plus size={17} /><span className="sr-only">Add {label.toLowerCase()}</span></button>
                        </div>
                      </section>
                    ))}
                  </div>

                  <div className="flex items-start gap-3 rounded-2xl bg-[var(--brand-blue)]/8 p-4">
                    <Lightbulb size={19} className="mt-0.5 shrink-0 text-[var(--brand-blue)]" />
                    <p className="text-sm leading-6 text-[var(--text-secondary)]"><span className="font-bold text-[var(--text-primary)]">A quick tip:</span> Skills from your AI-generated draft appear above. Keep the ones that genuinely match your experience, and add any others that fit the role.</p>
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

                  <div className="mt-6 grid gap-5 xl:grid-cols-[0.8fr_1.2fr]">
                    <div className="space-y-5">
                      <section className="rounded-2xl border border-[var(--border-soft)] bg-[var(--surface)] p-5">
                        <div className="flex items-center justify-between gap-4">
                          <div>
                            <div className="flex items-center gap-2"><ScanSearch size={18} className="text-[var(--brand-blue)]" /><h3 className="font-bold">ATS readiness</h3></div>
                            <p className="mt-1 text-xs leading-5 text-[var(--text-secondary)]">Based on the analysis returned with your AI-generated resume.</p>
                          </div>
                          {atsReadiness !== null ? <span className="text-2xl font-extrabold text-[var(--brand-blue)]">{atsReadiness}<span className="text-sm">/100</span></span> : <span className="text-sm font-semibold text-[var(--text-muted)]">Not scored</span>}
                        </div>
                        <div className="mt-4 h-2.5 overflow-hidden rounded-full bg-[var(--surface-strong)]">
                          <div className="h-full rounded-full bg-[var(--brand-blue)] transition-all" style={{ width: `${atsReadiness || 0}%` }} />
                        </div>
                        <p className="mt-2 text-xs text-[var(--text-secondary)]">{atsReadiness === null ? 'No ATS score was returned for this resume.' : atsReadiness >= 80 ? 'Strong match. Review the details below before downloading.' : 'Consider adding relevant skills and measurable achievements.'}</p>
                      </section>

                      <section className="rounded-2xl border border-[var(--border-soft)] bg-[var(--surface)] p-5">
                        <h3 className="font-bold">Final review</h3>
                        <p className="mt-1 text-xs text-[var(--text-secondary)]">Select a section to make a quick edit.</p>
                        <div className="mt-3 space-y-2">
                          {[
                            [1, 'About you', editorState.resume_data.personal_info.full_name && editorState.resume_data.personal_info.email],
                            [2, 'Experience', editorState.resume_data.work_experience.some((item) => item.role || item.company)],
                            [3, 'Education', editorState.resume_data.education.some((item) => item.degree || item.institution) || editorState.resume_data.languages.length > 0 || editorState.resume_data.certifications.length > 0],
                            [4, 'Skills', editorState.resume_data.skills.hard_skills.length + editorState.resume_data.skills.soft_skills.length + editorState.resume_data.skills.tools_technologies.length > 0],
                          ].map(([step, label, complete]) => (
                            <button key={step} type="button" onClick={() => { setCurrentStep(step); setIsFinished(false) }} className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-left transition hover:bg-[var(--surface-elevated)]">
                              <span className={complete ? 'text-[var(--brand-green)]' : 'text-[var(--text-muted)]'}>{complete ? <CheckCircle2 size={18} /> : <span className="block h-[18px] w-[18px] rounded-full border border-current" />}</span>
                              <span className="flex-1 text-sm font-semibold">{label}</span>
                              <span className="text-xs text-[var(--brand-blue)]">Edit</span>
                            </button>
                          ))}
                        </div>
                      </section>
                    </div>

                    <section className="rounded-2xl border border-[var(--border-soft)] bg-[var(--surface)] p-4 sm:p-6">
                      <div className="mb-4 flex items-center justify-between gap-3">
                        <div><h3 className="font-bold">Live resume preview</h3><p className="text-xs text-[var(--text-secondary)]">Updates as you edit your information.</p></div>
                        <span className="rounded-full bg-[var(--brand-green)]/10 px-2.5 py-1 text-xs font-bold text-[var(--brand-green)]">Preview</span>
                      </div>
                      <div className="mx-auto max-w-lg border border-slate-200 bg-white p-5 text-slate-800 shadow-md sm:p-7">
                        <div className={`border-b-2 pb-3 ${editorState.meta_data.recommended_template_id === 'TEMPL_CLASSIC_SERIF' ? 'border-amber-700' : editorState.meta_data.recommended_template_id === 'TEMPL_CREATIVE_MODERN' ? 'border-orange-500' : 'border-blue-600'}`}>
                          <h4 className="text-xl font-extrabold">{editorState.resume_data.personal_info.full_name || 'Your Name'}</h4>
                          <p className="mt-1 text-sm font-semibold text-slate-600">{editorState.resume_data.personal_info.professional_title || editorState.target_role || 'Professional Title'}</p>
                          <p className="mt-1 break-words text-[10px] text-slate-500">{[editorState.resume_data.personal_info.email, editorState.resume_data.personal_info.phone, editorState.resume_data.personal_info.location, editorState.resume_data.personal_info.linkedin_url, editorState.resume_data.personal_info.website_url].filter(Boolean).join(' · ') || 'Email · Phone · Location · LinkedIn'}</p>
                        </div>
                        {editorState.resume_data.summary ? <div className="mt-3"><h5 className="text-[10px] font-extrabold uppercase tracking-wider text-blue-700">Profile</h5><p className="mt-1 text-[10px] leading-4 text-slate-600">{editorState.resume_data.summary}</p></div> : null}
                        {editorState.resume_data.work_experience.some((item) => item.role || item.company) ? <div className="mt-3"><h5 className="text-[10px] font-extrabold uppercase tracking-wider text-blue-700">Experience</h5>{editorState.resume_data.work_experience.filter((item) => item.role || item.company).slice(0, 2).map((item, index) => <div key={`${item.company}-${index}`} className="mt-1.5"><p className="text-[10px] font-bold">{item.role || 'Role'}{item.company ? ` · ${item.company}` : ''}</p><p className="text-[9px] text-slate-500">{[item.location, item.duration].filter(Boolean).join(' · ')}</p><p className="line-clamp-2 text-[9px] leading-3 text-slate-600">{(item.achievements || []).slice(0, 1).join('')}</p></div>)}</div> : null}
                        {editorState.resume_data.education.some((item) => item.degree || item.institution) ? <div className="mt-3"><h5 className="text-[10px] font-extrabold uppercase tracking-wider text-blue-700">Education</h5>{editorState.resume_data.education.filter((item) => item.degree || item.institution).slice(0, 2).map((item, index) => <p key={`${item.institution}-${index}`} className="mt-1 text-[9px] text-slate-600">{[item.degree, item.institution, item.graduation_date || item.year].filter(Boolean).join(' · ')}</p>)}</div> : null}
                        {Object.values(editorState.resume_data.skills).some((items) => items.length) ? <div className="mt-3"><h5 className="text-[10px] font-extrabold uppercase tracking-wider text-blue-700">Skills</h5><p className="mt-1 text-[9px] leading-4 text-slate-600">{Object.values(editorState.resume_data.skills).flat().slice(0, 12).join(' · ')}</p></div> : null}
                        {editorState.resume_data.languages.length ? <div className="mt-3"><h5 className="text-[10px] font-extrabold uppercase tracking-wider text-blue-700">Languages</h5><p className="mt-1 text-[9px] text-slate-600">{editorState.resume_data.languages.join(' · ')}</p></div> : null}
                        {editorState.resume_data.certifications.length ? <div className="mt-3"><h5 className="text-[10px] font-extrabold uppercase tracking-wider text-blue-700">Certifications</h5><p className="mt-1 text-[9px] text-slate-600">{editorState.resume_data.certifications.join(' · ')}</p></div> : null}
                      </div>
                    </section>
                  </div>

                  <div className="mt-6 rounded-2xl border border-[var(--border-soft)] bg-[var(--surface)] p-5">
                    <div className="flex items-center gap-3">
                      <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[var(--brand-green)]/12 text-[var(--brand-green)]"><Check size={22} /></div>
                      <div><h3 className="font-bold">Your resume is ready to review</h3><p className="mt-1 text-sm text-[var(--text-secondary)]">{editorState.resume_data.personal_info.full_name || 'Your name'} · {editorState.target_role || editorState.resume_data.personal_info.professional_title || 'Professional profile'}</p></div>
                    </div>
                    <div className="mt-4 grid gap-3 sm:grid-cols-3">
                      {[
                        ['Experience', editorState.resume_data.work_experience.filter((item) => item.role || item.company).length],
                        ['Education', editorState.resume_data.education.filter((item) => item.degree || item.institution).length],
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
                      <div className="mt-4 grid gap-3 lg:grid-cols-2">
                        <div className="rounded-xl bg-[var(--surface)] p-4">
                          <p className="text-xs font-bold uppercase tracking-wide text-[var(--text-muted)]">Uploaded resume text</p>
                          <p className="mt-2 max-h-40 overflow-auto whitespace-pre-wrap text-sm leading-6 text-[var(--text-secondary)]">{editorState.raw_input || 'No original text was stored.'}</p>
                        </div>
                        <div className="rounded-xl bg-[var(--surface)] p-4">
                          <p className="text-xs font-bold uppercase tracking-wide text-[var(--text-muted)]">Improved summary & keywords</p>
                          <p className="mt-2 text-sm leading-6 text-[var(--text-secondary)]">{editorState.resume_data.summary || 'No summary generated.'}</p>
                          <p className="mt-3 text-xs font-bold text-[var(--text-muted)]">Skills included</p>
                          <p className="mt-1 text-sm leading-6 text-[var(--text-secondary)]">{editorState.resume_data.skills.hard_skills.join(', ') || 'No optimized skills detected.'}</p>
                          <p className="mt-3 text-xs font-bold text-[var(--text-muted)]">Improved achievements</p>
                          <ul className="mt-1 list-inside list-disc space-y-1 text-sm leading-5 text-[var(--text-secondary)]">
                            {editorState.resume_data.work_experience.flatMap((item) => item.achievements || []).slice(0, 3).map((achievement) => <li key={achievement}>{achievement}</li>)}
                          </ul>
                        </div>
                      </div>
                    </div>
                  ) : null}

                  <div className="mt-6 flex flex-wrap gap-3">
                    <button type="button" onClick={() => handleDownloadResume('pdf')} className="btn-secondary"><Download size={17} /> Download PDF</button>
                    <button type="button" onClick={() => handleDownloadResume('docx')} className="btn-secondary"><FileText size={17} /> Download DOCX</button>
                    <button type="button" onClick={handlePrintResume} className="btn-secondary"><Printer size={17} /> Print</button>
                  </div>
                </>
              ) : null}

              <div className="mt-8 flex flex-col-reverse justify-between gap-3 border-t border-[var(--border-soft)] pt-5 sm:flex-row">
                <button type="button" disabled={currentStep === 1} onClick={() => { setCurrentStep((step) => Math.max(1, step - 1)); setStepError('') }} className="btn-secondary disabled:cursor-not-allowed disabled:opacity-40">
                  <ArrowLeft size={17} /> Previous
                </button>
                <div className="flex flex-col-reverse gap-3 sm:flex-row">
                  {[2, 3, 4].includes(currentStep) ? <button type="button" onClick={() => continueToNextStep(true)} className="btn-secondary">Skip this section</button> : null}
                {currentStep < steps.length ? (
                  <button type="button" onClick={() => continueToNextStep()} className="btn-primary">
                    {currentStep === steps.length - 1 ? 'Review my resume' : 'Save & continue'} <ArrowRight size={17} />
                  </button>
                ) : (
                  <button type="button" onClick={finishResume} disabled={saving} className="btn-primary disabled:cursor-not-allowed disabled:opacity-50"><CheckCircle2 size={17} /> {saving ? 'Saving...' : 'Finish & save resume'}</button>
                )}
                </div>
              </div>
            </SectionCard>
                </motion.div>
              )}
            </main>
          </div>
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

const toFieldText = (value) => {
  if (value === null || value === undefined) return ''
  return typeof value === 'string' ? value : typeof value === 'number' || typeof value === 'boolean' ? String(value) : ''
}

const toMonthValue = (value) => (/^\d{4}-\d{2}/.test(value || '') ? value.slice(0, 7) : '')

// The AI returns list fields in inconsistent shapes (plain strings, or objects
// such as { language, proficiency } / { title, issuer, year }). Flatten every
// item to a display string so it is always safe to render as a React child.
const toListItemText = (item) => {
  if (item === null || item === undefined) return ''
  if (typeof item === 'string' || typeof item === 'number' || typeof item === 'boolean') return String(item).trim()
  if (Array.isArray(item)) return item.map(toListItemText).filter(Boolean).join(' · ')
  if (typeof item === 'object') return Object.values(item).map(toListItemText).filter(Boolean).join(' · ')
  return ''
}

const toStringList = (value) => {
  if (!value) return []
  const items = Array.isArray(value) ? value : [value]
  return items.map(toListItemText).filter(Boolean)
}

const normalizeSkills = (skills) => {
  if (Array.isArray(skills)) {
    return { ...emptyResumeData.skills, hard_skills: toStringList(skills) }
  }
  const source = skills && typeof skills === 'object' ? skills : {}
  return {
    hard_skills: toStringList(source.hard_skills || source.technical_skills),
    soft_skills: toStringList(source.soft_skills),
    tools_technologies: toStringList(source.tools_technologies || source.tools || source.technologies),
  }
}

const normalizeEducationItem = (item) => {
  const source = typeof item === 'string'
    ? { degree: item }
    : item && typeof item === 'object' ? item : {}
  const graduationDate = toFieldText(source.graduation_date || source.graduationDate || source.end_date)
  return {
    degree: toFieldText(source.degree || source.title || source.qualification || source.program),
    institution: toFieldText(source.institution || source.issuer || source.school || source.university),
    field_of_study: toFieldText(source.field_of_study || source.field || source.major),
    start_date: toMonthValue(toFieldText(source.start_date || source.startDate)),
    graduation_date: toMonthValue(graduationDate),
    description: toFieldText(source.description || source.details),
    year: toFieldText(source.year || source.graduation_year || graduationDate.slice(0, 4)),
    gpa_or_honors: toFieldText(source.gpa_or_honors || source.gpa || source.honors),
  }
}

const normalizeResume = (resume) => ({
  ...resume,
  meta_data: {
    recommended_template_id: 'TEMPL_GLOBAL_PRO',
    ats_score_forecast: null,
    image_processing_directive: null,
    ...(resume.meta_data || {}),
  },
  resume_data: {
    ...emptyResumeData,
    ...(resume.resume_data || {}),
    summary: toFieldText(resume.resume_data?.summary),
    personal_info: Object.fromEntries(
      Object.keys(emptyResumeData.personal_info).map((field) => [
        field,
        toFieldText(resume.resume_data?.personal_info?.[field]),
      ]),
    ),
    skills: normalizeSkills(resume.resume_data?.skills),
    work_experience: resume.resume_data?.work_experience?.length ? resume.resume_data.work_experience.map((item) => ({
      company: '',
      role: '',
      employment_type: '',
      location: '',
      start_date: '',
      end_date: '',
      duration: '',
      ...item,
      achievements: toStringList(item?.achievements),
      currently_working: typeof item.currently_working === 'boolean' ? item.currently_working : /present|current/i.test(item.duration || ''),
    })) : [{
      company: '',
      role: '',
      employment_type: '',
      location: '',
      start_date: '',
      end_date: '',
      currently_working: false,
      duration: '',
      achievements: [],
    }],
    education: resume.resume_data?.education?.length ? resume.resume_data.education.map(normalizeEducationItem) : [{
      degree: '',
      institution: '',
      field_of_study: '',
      start_date: '',
      graduation_date: '',
      description: '',
      year: '',
      gpa_or_honors: '',
    }],
    languages: toStringList(resume.resume_data?.languages),
    certifications: toStringList(resume.resume_data?.certifications),
  },
})

const getResumeCompletion = (resume) => {
  const data = resume?.resume_data
  if (!data) return {}
  const personal = data.personal_info || {}
  const experienceComplete = (data.work_experience || []).some((item) => (
    item.role?.trim() && item.company?.trim()
  )) || resume.experience_level?.toLowerCase() === 'no experience'
  const educationComplete = (data.education || []).some((item) => (
    item.degree?.trim() && item.institution?.trim()
  )) || (data.languages || []).length > 0 || (data.certifications || []).length > 0
  const skillsComplete = Object.values(data.skills || {}).some((items) => Array.isArray(items) && items.length > 0)
  return {
    1: Boolean(personal.full_name?.trim() && isValidEmail(personal.email)),
    2: Boolean(experienceComplete),
    3: Boolean(educationComplete),
    4: Boolean(skillsComplete),
    5: false,
  }
}

const isValidEmail = (email = '') => typeof email === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())

const getAtsReadiness = (resume) => {
  const forecast = Number.parseFloat(resume?.meta_data?.ats_score_forecast)
  if (Number.isFinite(forecast)) return Math.max(0, Math.min(100, Math.round(forecast)))

  const breakdown = Object.values(resume?.meta_data?.ats_breakdown || {})
    .map((value) => Number.parseFloat(value))
    .filter(Number.isFinite)
  if (!breakdown.length) return null
  return Math.max(0, Math.min(100, Math.round(breakdown.reduce((total, value) => total + value, 0) / breakdown.length)))
}

const getMaxUnlockedStep = (resume) => {
  const completed = getResumeCompletion(resume)
  let maxUnlocked = 1
  for (let step = 1; step < 5; step += 1) {
    if (!completed[step]) break
    maxUnlocked = step + 1
  }
  return maxUnlocked
}

const formatEmploymentPeriod = (experience) => {
  const start = experience.start_date ? formatResumeDate(experience.start_date) : ''
  const end = experience.currently_working
    ? 'Present'
    : experience.end_date
      ? formatResumeDate(experience.end_date)
      : ''
  return [start, end].filter(Boolean).join(' – ')
}

const formatResumeDate = (value) => {
  if (!/^\d{4}-\d{2}$/.test(value)) return value
  const [year, month] = value.split('-')
  return new Date(Number(year), Number(month) - 1).toLocaleDateString('en', { month: 'short', year: 'numeric' })
}

const splitLines = (value) => value.split('\n').map((item) => item.trim()).filter(Boolean)
const escapeHtml = (value) => String(value)
  .replaceAll('&', '&amp;')
  .replaceAll('<', '&lt;')
  .replaceAll('>', '&gt;')
  .replaceAll('"', '&quot;')
export default ResumeBuilderPage
