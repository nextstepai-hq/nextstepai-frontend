import { useRef, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { Upload, Briefcase, Sparkles, AlertCircle, ArrowRight, FileCheck, Target, CheckCircle2, TrendingUp, Trophy, ChevronLeft, ChevronRight } from 'lucide-react'
import toast from 'react-hot-toast'
import { skillGapAPI, skillAssessmentAPI, roadmapAPI } from '../services/api'
import { PageContainer, PageIntro, SectionCard } from '../components/AppShell'
import ResumeScanner from '../components/ResumeScanner'
import RoadmapGenerationExperience from '../components/RoadmapGenerationExperience'
import AnimatedNumber from '../components/AnimatedNumber'
import { Confetti, QuestionStage, QuizOption, QuizProgress, ScoreRing, useQuizHotkeys } from '../components/quiz/QuizKit'
import { useDocumentMeta } from '../hooks/useDocumentMeta'
import LanguageSwitcher from '../components/LanguageSwitcher'
import { useLearningLanguage } from '../components/LanguageProvider'

const fadeUp = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.5, ease: "easeOut" } }
}

const staggerContainer = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.1 }
  }
}

// Existing brand tokens, used for the interview-priority breakdown.
const PRIORITY_LEVELS = [
  { level: 'Critical', color: 'var(--brand-orange)' },
  { level: 'High', color: 'var(--brand-lilac)' },
  { level: 'Medium', color: 'var(--brand-blue)' },
  { level: 'Helpful', color: 'var(--brand-green)' },
]

const AnalyzePage = () => {
  const { language } = useLearningLanguage()
  const reduceMotion = useReducedMotion()
  const [searchParams] = useSearchParams()
  const careerStage = searchParams.get('career_stage')

  useDocumentMeta({
    title: 'Analyze Skills | NextStep AI',
    description: 'Upload a resume and generate targeted education recommendations and roadmap inputs.',
    robots: 'noindex, follow',
  })

  const [resume, setResume] = useState(null)
  const [jobDescription, setJobDescription] = useState('')
  const [targetRole, setTargetRole] = useState(() => searchParams.get('target_role') || '')
  const [analyzing, setAnalyzing] = useState(false)
  const [generating, setGenerating] = useState(false)
  const [analysis, setAnalysis] = useState(null)
  const [industry, setIndustry] = useState('')
  const [experienceLevel, setExperienceLevel] = useState(careerStage || '')
  const [selectedSkills, setSelectedSkills] = useState([])
  const [assessment, setAssessment] = useState(null)
  const [assessmentAnswers, setAssessmentAnswers] = useState({})
  const [assessmentResult, setAssessmentResult] = useState(null)
  const [startingAssessment, setStartingAssessment] = useState(false)
  const [submittingAssessment, setSubmittingAssessment] = useState(false)
  const [assessmentQuestionIndex, setAssessmentQuestionIndex] = useState(0)
  const [assessmentDirection, setAssessmentDirection] = useState(1)
  const [addingWeakSkillsToRoadmap, setAddingWeakSkillsToRoadmap] = useState(false)
  // Resume scanner: { phase, progress, startedAt, failedDuringUpload, error, result }
  const [scan, setScan] = useState(null)
  // Roadmap generation overlay: { status, startedAt, error, roadmapId, payload }
  const [roadmapGen, setRoadmapGen] = useState(null)
  const lastRoadmapRequest = useRef(null)
  const navigate = useNavigate()

  const scrollToTop = () => window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' })

  const handleFileChange = (event) => {
    const file = event.target.files[0]
    if (file && file.type === 'application/pdf') {
      setResume(file)
    } else {
      toast.error('Please upload a PDF file')
    }
  }

  const runAnalysis = async () => {
    if (!resume) {
      toast.error('Please upload your resume')
      return
    }

    setAnalyzing(true)
    setScan({ phase: 'uploading', progress: 0, startedAt: Date.now(), failedDuringUpload: false, error: null, result: null })
    scrollToTop()

    try {
      const formData = new FormData()
      formData.append('resume', resume)
      formData.append('target_role', targetRole)
      formData.append('job_description', jobDescription)
      formData.append('language', language.queryLabel)
      formData.append('industry', industry)
      formData.append('experience_level', experienceLevel)

      const { data } = await skillGapAPI.analyze(formData, {
        // Real upload progress from the browser; once every byte is sent the
        // server-side steps take over (they report no progress of their own).
        onUploadProgress: (event) => {
          if (!event.total) return
          const progress = Math.min(100, Math.round((event.loaded / event.total) * 100))
          setScan((current) => (current?.phase === 'uploading'
            ? { ...current, progress, phase: progress >= 100 ? 'processing' : 'uploading' }
            : current))
        },
      })
      setAnalysis(data)
      setIndustry(data.industry || industry)
      setExperienceLevel(data.experience_level || experienceLevel)
      setSelectedSkills(Array.isArray(data.current_skills) ? [...new Set(data.current_skills)].slice(0, 4) : [])
      setScan((current) => (current ? { ...current, phase: 'complete', result: data } : current))
      toast.success('Analysis complete!')
    } catch (error) {
      const message = error.response?.data?.message || 'Analysis failed'
      setScan((current) => (current
        ? { ...current, phase: 'error', error: message, failedDuringUpload: current.phase === 'uploading' && !error.response }
        : current))
      toast.error(message)
    } finally {
      setAnalyzing(false)
    }
  }

  const handleAnalyze = (event) => {
    event.preventDefault()
    runAnalysis()
  }

  const handleScanContinue = () => {
    setScan(null)
    scrollToTop()
  }

  const handleScanEdit = () => setScan(null)

  /**
   * Shared by both roadmap buttons. Keeps the request so "Try again" re-sends
   * exactly the same payload; the analysis on this page is untouched on failure.
   */
  const runRoadmapGeneration = async ({ payload, setBusy, successMessage, fallbackError }) => {
    lastRoadmapRequest.current = { payload, setBusy, successMessage, fallbackError }
    setBusy(true)
    setRoadmapGen({ status: 'generating', startedAt: Date.now(), error: null, roadmapId: null, payload })

    try {
      const { data } = await roadmapAPI.generate(payload)
      toast.success(successMessage)
      setRoadmapGen((current) => (current ? { ...current, status: 'success', roadmapId: data.id } : current))
    } catch (error) {
      const message = error.response?.data?.message || fallbackError
      toast.error(message)
      setRoadmapGen((current) => (current ? { ...current, status: 'error', error: message } : current))
    } finally {
      setBusy(false)
    }
  }

  const handleRoadmapRetry = () => {
    if (lastRoadmapRequest.current) runRoadmapGeneration(lastRoadmapRequest.current)
  }

  const handleRoadmapComplete = () => {
    if (roadmapGen?.roadmapId) navigate(`/roadmap/${roadmapGen.roadmapId}`)
  }

  const handleGenerateRoadmap = async () => {
    if (!analysis) return

    await runRoadmapGeneration({
      payload: {
        target_role: targetRole,
        job_description: jobDescription,
        skill_gaps: analysis.skill_gaps,
        current_skills: analysis.current_skills,
        language: language.queryLabel,
      },
      setBusy: setGenerating,
      successMessage: 'Roadmap generated!',
      fallbackError: 'Failed to generate roadmap',
    })
  }

  const handleToggleAssessmentSkill = (skill) => {
    setSelectedSkills((current) => {
      if (current.includes(skill)) {
        return current.filter((item) => item !== skill)
      }
      if (current.length >= 4) {
        toast.error('Choose up to 4 skills per test')
        return current
      }
      return [...current, skill]
    })
  }

  const handleStartAssessment = async () => {
    if (!selectedSkills.length) {
      toast.error('Select at least one current skill to test')
      return
    }

    setStartingAssessment(true)
    try {
      const { data } = await skillAssessmentAPI.generate({
        skills: selectedSkills,
        target_role: targetRole,
        industry: analysis.industry || industry,
        experience_level: analysis.experience_level || experienceLevel,
        language: language.queryLabel,
      })
      setAssessment(data)
      setAssessmentAnswers({})
      setAssessmentResult(null)
      setAssessmentQuestionIndex(0)
      toast.success(`${data.question_count} tailored questions are ready`)
    } catch (error) {
      toast.error(error.response?.data?.message || 'Could not create the skills test')
    } finally {
      setStartingAssessment(false)
    }
  }

  const handleSubmitAssessment = async () => {
    if (!assessment) return
    if (Object.keys(assessmentAnswers).length !== assessment.questions.length) {
      toast.error('Answer each question before finishing')
      return
    }

    setSubmittingAssessment(true)
    try {
      const { data } = await skillAssessmentAPI.submit(assessment.id, assessmentAnswers)
      setAssessmentResult(data.result)
      toast.success(`Test complete! +${data.result.xp_awarded} XP earned`)
    } catch (error) {
      toast.error(error.response?.data?.message || 'Could not submit the skills test')
    } finally {
      setSubmittingAssessment(false)
    }
  }

  const handleRoadmapFromResults = async () => {
    if (!assessmentResult) return
    const belowProfessional = assessmentResult.skills.filter((skill) => skill.percentage < 80)
    const belowProfessionalSkills = belowProfessional.map((skill) => skill.skill_name)
    const combinedGaps = [...new Set([...skillGaps, ...belowProfessionalSkills])]
    if (!combinedGaps.length) {
      toast.success('Excellent work — your tested skills are at professional level!')
      return
    }

    await runRoadmapGeneration({
      payload: {
        target_role: targetRole,
        job_description: [
          jobDescription,
          `Industry: ${analysis.industry || industry || 'Not specified'}. Experience level: ${analysis.experience_level || experienceLevel || 'Not specified'}.`,
          `Prioritize these assessment results: ${belowProfessional.map((skill) => `${skill.skill_name} (${skill.percentage}% - ${skill.level})`).join(', ') || 'No tested skills below professional level.'}`,
        ].filter(Boolean).join('\n\n'),
        skill_gaps: combinedGaps,
        current_skills: currentSkills.filter((skill) => !belowProfessionalSkills.includes(skill)),
        language: language.queryLabel,
      },
      setBusy: setAddingWeakSkillsToRoadmap,
      successMessage: 'Your improvement roadmap is ready',
      fallbackError: 'Could not build your improvement roadmap',
    })
  }

  const handleStartOver = () => {
    setAnalysis(null)
    setSelectedSkills([])
    setAssessment(null)
    setAssessmentAnswers({})
    setAssessmentResult(null)
    setAssessmentQuestionIndex(0)
  }

  const currentSkills = Array.isArray(analysis?.current_skills) ? analysis.current_skills : []
  const skillGaps = Array.isArray(analysis?.skill_gaps) ? analysis.skill_gaps : []
  const skillImportance = Array.isArray(analysis?.skill_importance) ? analysis.skill_importance : []
  const getSkillImportance = (skillName) => skillImportance.find(
    (item) => item.skill?.toLowerCase() === skillName.toLowerCase(),
  )
  const totalSkills = currentSkills.length + skillGaps.length
  const skillCoverage = totalSkills ? Math.round((currentSkills.length / totalSkills) * 100) : 0
  const assessmentQuestion = assessment?.questions?.[assessmentQuestionIndex]
  const goToAssessmentQuestion = (index) => {
    if (!assessment || index < 0 || index >= assessment.questions.length) return
    setAssessmentDirection(index > assessmentQuestionIndex ? 1 : -1)
    setAssessmentQuestionIndex(index)
  }
  useQuizHotkeys({
    enabled: Boolean(assessmentQuestion) && !assessmentResult && !submittingAssessment,
    optionCount: assessmentQuestion?.options?.length || 0,
    onPick: (index) => setAssessmentAnswers((current) => ({ ...current, [assessmentQuestion.id]: assessmentQuestion.options[index] })),
    onNext: () => {
      if (!assessmentAnswers[assessmentQuestion?.id]) return
      if (assessmentQuestionIndex < assessment.questions.length - 1) goToAssessmentQuestion(assessmentQuestionIndex + 1)
      else handleSubmitAssessment()
    },
  })
  // Interview-priority breakdown of the gaps, only from importance data the analysis returned.
  const gapPriorities = PRIORITY_LEVELS
    .map((item) => ({
      ...item,
      count: skillGaps.filter((skill) => getSkillImportance(skill)?.interview_importance === item.level).length,
    }))
    .filter((item) => item.count > 0)
  const prioritizedGapCount = gapPriorities.reduce((sum, item) => sum + item.count, 0)

  const roadmapOverlay = (
    <AnimatePresence>
      {roadmapGen ? (
        <RoadmapGenerationExperience
          key="roadmap-generation"
          status={roadmapGen.status}
          startedAt={roadmapGen.startedAt}
          error={roadmapGen.error}
          targetRole={roadmapGen.payload?.target_role}
          skillGaps={roadmapGen.payload?.skill_gaps}
          currentSkillsCount={Array.isArray(roadmapGen.payload?.current_skills) ? roadmapGen.payload.current_skills.length : 0}
          onRetry={handleRoadmapRetry}
          onClose={() => setRoadmapGen(null)}
          onComplete={handleRoadmapComplete}
        />
      ) : null}
    </AnimatePresence>
  )

  if (scan) {
    return (
      <PageContainer narrow>
        <ResumeScanner
          phase={scan.phase}
          fileName={resume?.name}
          fileSize={resume?.size}
          uploadProgress={scan.progress}
          failedDuringUpload={scan.failedDuringUpload}
          startedAt={scan.startedAt}
          result={scan.result}
          error={scan.error}
          onRetry={runAnalysis}
          onEdit={handleScanEdit}
          onContinue={handleScanContinue}
        />
      </PageContainer>
    )
  }

  return (
    <PageContainer narrow>
      <PageIntro
        eyebrow="Skill Gap Analysis"
        title="Turn a resume into a learning plan"
        description={`Upload your resume, define your target role, and generate a customized roadmap for ${language.label}-based preparation.`}
        actions={<LanguageSwitcher />}
      />

      {roadmapOverlay}

      {!analysis ? (
        <motion.form 
          initial="hidden" 
          animate="visible" 
          variants={staggerContainer} 
          onSubmit={handleAnalyze} 
          className="space-y-6"
        >
          <motion.div variants={fadeUp}>
            <SectionCard className="border-[var(--brand-blue)]/30 shadow-lg shadow-[var(--brand-blue)]/5 relative overflow-hidden">
              <div className="absolute top-0 right-0 w-64 h-64 bg-[var(--brand-blue)] rounded-full mix-blend-screen filter blur-[80px] opacity-10 pointer-events-none"></div>
              
              <label className="mb-4 block text-lg font-bold">Upload Resume (PDF)</label>
              <label data-tour="analyze-resume" className="block cursor-pointer rounded-3xl border-2 border-dashed border-[var(--brand-blue)]/40 bg-[var(--brand-blue)]/5 p-12 text-center transition-all hover:border-[var(--brand-blue)] hover:bg-[var(--brand-blue)]/10">
                <input type="file" accept=".pdf" onChange={handleFileChange} className="hidden" />
                
                {resume ? (
                  <div className="flex flex-col items-center justify-center animate-fade-in">
                    <div className="w-16 h-16 rounded-full bg-[var(--brand-green)]/20 text-[var(--brand-green)] flex items-center justify-center mb-4">
                       <FileCheck size={32} />
                    </div>
                    <div className="inline-flex items-center gap-2 rounded-full bg-[var(--brand-green)]/15 px-4 py-2 text-sm font-bold text-[var(--text-primary)]">
                      {resume.name}
                    </div>
                    <p className="mt-3 text-xs text-[var(--text-secondary)]">Click to change file</p>
                  </div>
                ) : (
                  <div className="flex flex-col items-center justify-center text-[var(--brand-blue)]">
                    <div className="w-16 h-16 rounded-full bg-[var(--brand-blue)]/10 flex items-center justify-center mb-4">
                      <Upload size={32} />
                    </div>
                    <p className="text-lg font-bold text-[var(--text-primary)]">Drag and drop your PDF here</p>
                    <p className="mt-2 text-sm text-[var(--text-secondary)]">or click to browse from your computer (Max 10MB)</p>
                  </div>
                )}
              </label>
            </SectionCard>
          </motion.div>

          <motion.div variants={fadeUp} className="grid md:grid-cols-2 gap-6">
            <SectionCard>
              <label className="mb-4 block text-lg font-bold">Target Role</label>
              <div className="relative">
                <Briefcase className="absolute left-4 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" size={18} />
                <input
                  id="target-role"
                  data-tour="analyze-role"
                  type="text"
                  value={targetRole}
                  onChange={(event) => setTargetRole(event.target.value)}
                  className="input-field pl-12 bg-[var(--surface)]"
                  placeholder="e.g. Full Stack Developer"
                  required
                />
                {careerStage ? (
                  <p className="mt-2 pl-12 text-xs leading-5 text-[var(--text-secondary)]">
                    Your selected experience stage: <strong>{careerStage}</strong>. Add relevant
                    experience details to the job description below to include them in your analysis.
                  </p>
                ) : null}
              </div>
            </SectionCard>

            <SectionCard>
              <div data-tour="analyze-language">
                <label className="mb-4 block text-lg font-bold">Preparation Language</label>
                <div className="rounded-[1rem] bg-[var(--surface)] p-4 flex items-center justify-between">
                  <div>
                    <p className="text-sm font-bold text-[var(--brand-blue)]">{language.label}</p>
                    <p className="text-xs text-[var(--text-secondary)]">For lessons & videos</p>
                  </div>
                  <LanguageSwitcher />
                </div>
              </div>
            </SectionCard>

            <SectionCard>
              <label htmlFor="industry" className="mb-4 block text-lg font-bold">Industry</label>
              <input
                id="industry"
                type="text"
                value={industry}
                onChange={(event) => setIndustry(event.target.value)}
                className="input-field bg-[var(--surface)]"
                placeholder="e.g. FinTech, healthcare, e-commerce"
              />
              <p className="mt-2 text-xs leading-5 text-[var(--text-secondary)]">Leave blank to let the resume analysis estimate it.</p>
            </SectionCard>

            <SectionCard>
              <label htmlFor="experience-level" className="mb-4 block text-lg font-bold">Experience level</label>
              <input
                id="experience-level"
                type="text"
                value={experienceLevel}
                onChange={(event) => setExperienceLevel(event.target.value)}
                className="input-field bg-[var(--surface)]"
                placeholder="e.g. Junior, 3 years, Senior"
              />
              <p className="mt-2 text-xs leading-5 text-[var(--text-secondary)]">Used to set a fair difficulty for your skills test.</p>
            </SectionCard>
          </motion.div>

          <motion.div variants={fadeUp}>
            <SectionCard>
              <div className="mb-4 flex items-center justify-between">
                <label htmlFor="job-description" className="block text-lg font-bold">Job Description <span className="text-xs font-normal text-[var(--text-muted)]">(Optional)</span></label>
              </div>
              <textarea
                id="job-description"
                data-tour="analyze-description"
                value={jobDescription}
                onChange={(event) => setJobDescription(event.target.value)}
                className="input-field min-h-[160px] resize-none bg-[var(--surface)]"
                placeholder="Paste a job description here for a more targeted analysis, or leave it empty..."
              />
              <p className="mt-2 text-xs leading-5 text-[var(--text-secondary)]">
                Leave this empty to analyze your resume against the standard requirements for your target role.
              </p>
            </SectionCard>
          </motion.div>

          <motion.div data-tour="analyze-submit" variants={fadeUp} className="pt-4">
            <button type="submit" disabled={analyzing || !resume} className="btn-primary w-full py-4 text-lg shadow-lg shadow-[var(--brand-orange)]/20 hover:scale-[1.02] transition-transform">
              <Sparkles size={20} />
              <span>{analyzing ? 'Analyzing Profile...' : 'Analyze Skills & Generate Profile'}</span>
            </button>
          </motion.div>
        </motion.form>
      ) : (
        <motion.div 
          initial="hidden" 
          animate="visible" 
          variants={staggerContainer} 
          className="space-y-6"
        >
          <motion.div variants={fadeUp}>
            <SectionCard className="border-[var(--brand-green)]/30 relative overflow-hidden">
              <div className="absolute top-0 right-0 w-64 h-64 bg-[var(--brand-green)] rounded-full mix-blend-screen filter blur-[80px] opacity-10 pointer-events-none"></div>
              
              <div className="mb-6 flex items-center gap-3 border-b border-[var(--border-soft)] pb-4">
                <div className="w-10 h-10 rounded-xl bg-[var(--brand-green)]/20 text-[var(--brand-green)] flex items-center justify-center">
                  <Sparkles size={20} />
                </div>
                <div>
                  <h2 className="text-2xl font-bold">Your skill analysis</h2>
                  <p className="mt-1 text-sm text-[var(--text-secondary)]">A visual snapshot of your strengths and what to learn next.</p>
                </div>
              </div>

              <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.45 }}
                className="mb-8 grid items-center gap-6 rounded-2xl border border-[var(--border-soft)] bg-[var(--surface)] p-5 sm:grid-cols-[auto_1fr] sm:p-6"
              >
                <motion.div
                  initial={{ scale: 0.75, rotate: -20 }}
                  animate={{ scale: 1, rotate: 0 }}
                  transition={{ type: 'spring', stiffness: 150, damping: 16, delay: 0.1 }}
                  className="mx-auto flex h-36 w-36 items-center justify-center rounded-full p-2"
                  style={{
                    background: `conic-gradient(var(--brand-green) ${skillCoverage}%, var(--brand-orange) ${skillCoverage}% 100%)`,
                  }}
                  role="img"
                  aria-label={`${skillCoverage}% of the listed role skills were found in your resume`}
                >
                  <div className="flex h-full w-full flex-col items-center justify-center rounded-full bg-[var(--surface-elevated)]">
                    <AnimatedNumber value={skillCoverage} suffix="%" className="text-3xl font-extrabold" />
                    <span className="mt-1 text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">skills matched</span>
                  </div>
                </motion.div>
                <div>
                  <p className="text-lg font-extrabold">Your starting point</p>
                  <p className="mt-1 text-sm leading-6 text-[var(--text-secondary)]">
                    This shows how the skills identified for your target role are split between skills found in your resume and skills to build. It is a guide, not a hiring score.
                  </p>
                  <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-sm font-semibold">
                    <span className="inline-flex items-center gap-2 text-[var(--text-primary)]">
                      <span className="h-2.5 w-2.5 rounded-full bg-[var(--brand-green)]" />
                      {currentSkills.length} strengths
                    </span>
                    <span className="inline-flex items-center gap-2 text-[var(--text-primary)]">
                      <span className="h-2.5 w-2.5 rounded-full bg-[var(--brand-orange)]" />
                      {skillGaps.length} to build
                    </span>
                  </div>
                  <div className="mt-4 h-2.5 overflow-hidden rounded-full bg-[var(--brand-orange)]/20" aria-hidden="true">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${skillCoverage}%` }}
                      transition={{ duration: 0.8, delay: 0.2, ease: 'easeOut' }}
                      className="h-full rounded-full bg-[var(--brand-green)]"
                    />
                  </div>
                </div>
              </motion.div>

              <div data-tour="analysis-result-summary" className="grid gap-8 md:grid-cols-2">
                <div className="bg-[var(--surface)] rounded-2xl p-5 border border-[var(--border-soft)]">
                  <h3 className="mb-4 text-sm font-bold uppercase tracking-wider text-[var(--brand-green)] flex items-center gap-2">
                    <FileCheck size={16}/> Skills found in your resume
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    {currentSkills.length ? currentSkills.map((skill, index) => (
                      <motion.span
                        key={skill}
                        initial={{ opacity: 0, scale: 0.85 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={{ delay: index * 0.04 }}
                        className="inline-flex items-center gap-1.5 rounded-full border border-[var(--brand-green)]/20 bg-[var(--brand-green)]/15 px-3 py-1.5 text-sm font-semibold text-[var(--text-primary)] shadow-sm"
                      >
                        <CheckCircle2 size={14} className="text-[var(--brand-green)]" />
                        {skill}
                      </motion.span>
                    )) : <p className="text-sm leading-6 text-[var(--text-secondary)]">No matching skills were found in the uploaded resume. Add more experience or project details and try again.</p>}
                  </div>
                </div>

                <div className="bg-[var(--surface)] rounded-2xl p-5 border border-[var(--border-soft)]">
                  <h3 className="mb-4 text-sm font-bold uppercase tracking-wider text-[var(--brand-orange)] flex items-center gap-2">
                    <TrendingUp size={16}/> Skills to build next
                  </h3>
                  {prioritizedGapCount > 0 ? (
                    <div className="mb-4">
                      <p className="mb-2 text-xs font-semibold text-[var(--text-secondary)]">Interview priority of these skills</p>
                      <div
                        className="flex h-2.5 gap-0.5 overflow-hidden rounded-full bg-[var(--surface-strong)]"
                        role="img"
                        aria-label={gapPriorities.map((item) => `${item.count} ${item.level}`).join(', ')}
                      >
                        {gapPriorities.map((item, index) => (
                          <motion.span
                            key={item.level}
                            className="h-full origin-left"
                            style={{ width: `${(item.count / prioritizedGapCount) * 100}%`, background: item.color }}
                            initial={reduceMotion ? false : { scaleX: 0 }}
                            animate={{ scaleX: 1 }}
                            transition={{ duration: 0.6, delay: 0.2 + index * 0.12, ease: 'easeOut' }}
                          />
                        ))}
                      </div>
                      <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs font-semibold text-[var(--text-secondary)]">
                        {gapPriorities.map((item) => (
                          <span key={item.level} className="inline-flex items-center gap-1.5">
                            <span className="h-2 w-2 rounded-full" style={{ background: item.color }} />
                            {item.count} {item.level}
                          </span>
                        ))}
                      </div>
                    </div>
                  ) : null}
                  <div className="grid gap-2">
                    {skillGaps.length ? skillGaps.map((skill, index) => (
                      <motion.span
                        key={skill}
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: index * 0.05 }}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--brand-orange)]/20 bg-[var(--brand-orange)]/10 px-3 py-2 text-sm font-semibold text-[var(--text-primary)] shadow-sm"
                      >
                        <span className="inline-flex items-center gap-1.5">
                          <Target size={14} className="text-[var(--brand-orange)]" />
                          {skill}
                        </span>
                        <span className="flex flex-wrap gap-2 text-xs font-medium text-[var(--text-secondary)]">
                          {getSkillImportance(skill)?.market_usage_percent !== null
                            && getSkillImportance(skill)?.market_usage_percent !== undefined
                            ? <span>{getSkillImportance(skill).market_usage_percent}% industry use estimate</span>
                            : null}
                          {getSkillImportance(skill)?.interview_importance
                            ? <span>Interview: {getSkillImportance(skill).interview_importance}</span>
                            : null}
                        </span>
                        {Number.isFinite(Number(getSkillImportance(skill)?.market_usage_percent))
                          && getSkillImportance(skill)?.market_usage_percent !== null ? (
                          <span className="block h-1 basis-full overflow-hidden rounded-full bg-[var(--surface-strong)]" aria-hidden="true">
                            <motion.span
                              className="block h-full origin-left rounded-full bg-[var(--brand-orange)]"
                              style={{ width: `${Math.max(0, Math.min(100, Number(getSkillImportance(skill).market_usage_percent)))}%` }}
                              initial={reduceMotion ? false : { scaleX: 0 }}
                              animate={{ scaleX: 1 }}
                              transition={{ duration: 0.7, delay: 0.3 + index * 0.05, ease: 'easeOut' }}
                            />
                          </span>
                        ) : null}
                      </motion.span>
                    )) : <p className="text-sm leading-6 text-[var(--text-secondary)]">No skill gaps were identified for this role. Keep practicing and check the recommendations below.</p>}
                  </div>
                </div>
              </div>

              {totalSkills === 0 ? (
                <p className="mt-5 text-xs leading-5 text-[var(--text-muted)]">No skills were returned for this analysis, so the visual summary is empty.</p>
              ) : null}

              {analysis.recommendations ? (
                <div className="mt-8 rounded-2xl bg-[var(--brand-blue)]/5 border border-[var(--brand-blue)]/20 p-6">
                  <div className="flex items-start gap-4">
                    <div className="w-8 h-8 shrink-0 rounded-full bg-[var(--brand-blue)]/20 text-[var(--brand-blue)] flex items-center justify-center">
                      <AlertCircle size={16} />
                    </div>
                    <div>
                      <p className="text-xs font-bold uppercase tracking-[0.2em] text-[var(--brand-blue)] mb-2">AI Recommendations</p>
                      <p className="text-base leading-relaxed text-[var(--text-primary)]">{analysis.recommendations}</p>
                    </div>
                  </div>
                </div>
              ) : null}
            </SectionCard>
          </motion.div>

          <motion.div variants={fadeUp}>
            <SectionCard className="border-[var(--brand-blue)]/25">
              <div className="mb-5 flex items-start gap-3">
                <div className="rounded-2xl bg-[var(--brand-blue)]/12 p-3 text-[var(--brand-blue)]">
                  <Trophy size={20} />
                </div>
                <div>
                  <h2 className="text-xl font-bold sm:text-2xl">Prove your existing skills</h2>
                  <p className="mt-1 text-sm leading-6 text-[var(--text-secondary)]">
                    Take a skill-by-skill test or combine up to four skills. Each skill gets five practical, role-level questions.
                  </p>
                  <p className="mt-2 text-xs text-[var(--text-muted)]">
                    {analysis.industry || industry || 'Industry to be confirmed'} · {analysis.experience_level || experienceLevel || 'Experience level to be confirmed'} · {targetRole}
                  </p>
                </div>
              </div>

              {!assessment ? (
                <>
                  {currentSkills.length ? (
                    <div className="grid gap-3 sm:grid-cols-2">
                      {currentSkills.map((skill) => {
                        const importance = getSkillImportance(skill)
                        const checked = selectedSkills.includes(skill)
                        return (
                          <label
                            key={skill}
                            className={`cursor-pointer rounded-2xl border p-4 transition ${
                              checked
                                ? 'border-[var(--brand-blue)] bg-[var(--brand-blue)]/10 shadow-sm'
                                : 'border-[var(--border-soft)] bg-[var(--surface)] hover:border-[var(--brand-blue)]/50'
                            }`}
                          >
                            <span className="flex items-start gap-3">
                              <input
                                type="checkbox"
                                checked={checked}
                                disabled={startingAssessment}
                                onChange={() => handleToggleAssessmentSkill(skill)}
                                className="mt-1 h-4 w-4 accent-[var(--brand-blue)]"
                              />
                              <span className="min-w-0 flex-1">
                                <span className="block font-bold text-[var(--text-primary)]">{skill}</span>
                                <span className="mt-2 flex flex-wrap gap-2 text-xs">
                                  <span className="rounded-full bg-[var(--surface-elevated)] px-2.5 py-1 text-[var(--text-secondary)]">
                                    {importance?.market_usage_percent !== null
                                      && importance?.market_usage_percent !== undefined
                                      && Number.isFinite(Number(importance.market_usage_percent))
                                      ? `${importance.market_usage_percent}% industry use estimate`
                                      : 'Industry use estimate unavailable'}
                                  </span>
                                  {importance?.interview_importance ? (
                                    <span className="rounded-full bg-[var(--brand-orange)]/15 px-2.5 py-1 font-semibold text-[var(--text-primary)]">
                                      Interview: {importance.interview_importance}
                                    </span>
                                  ) : null}
                                </span>
                              </span>
                            </span>
                          </label>
                        )
                      })}
                    </div>
                  ) : (
                    <div className="rounded-2xl bg-[var(--surface)] p-5 text-sm leading-6 text-[var(--text-secondary)]">
                      No existing skills were detected in this resume, so there is nothing to test yet. Add projects or experience details to the resume and analyze again.
                    </div>
                  )}

                  {currentSkills.length ? (
                    <>
                      <p className="mt-3 text-xs leading-5 text-[var(--text-muted)]">
                        Market percentages are AI-generated estimates for this role and industry, not official hiring statistics. Choose one skill for an individual test or several for a combined test.
                      </p>
                      <button
                        type="button"
                        onClick={handleStartAssessment}
                        disabled={!selectedSkills.length || startingAssessment}
                        className="btn-primary mt-5 w-full justify-center py-3"
                      >
                        <Sparkles size={18} />
                        {startingAssessment
                          ? 'Building your tailored test...'
                          : selectedSkills.length === 1
                            ? `Start individual test · ${selectedSkills.length * 5} questions`
                            : `Start combined test · ${selectedSkills.length * 5} questions`}
                      </button>
                    </>
                  ) : null}
                </>
              ) : null}

              {assessment && !assessmentResult ? (
                <div className="rounded-2xl border border-[var(--border-soft)] bg-[var(--surface)] p-4 sm:p-6">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <span className="rounded-full bg-[var(--brand-blue)]/10 px-3 py-1.5 text-xs font-bold text-[var(--brand-blue)]">
                      {assessmentQuestion?.skill_name} · {assessmentQuestion?.difficulty}
                    </span>
                    <span className="text-sm font-bold text-[var(--text-secondary)]">
                      Question {assessmentQuestionIndex + 1} of {assessment.questions.length}
                    </span>
                  </div>
                  <div className="mt-3">
                    <QuizProgress
                      total={assessment.questions.length}
                      current={assessmentQuestionIndex}
                      isAnswered={(i) => Boolean(assessmentAnswers[assessment.questions[i]?.id])}
                    />
                  </div>

                  {assessmentQuestion ? (
                    <QuestionStage stageKey={assessmentQuestion.id} direction={assessmentDirection} className="mt-5">
                      <h3 className="text-lg font-bold leading-7 text-[var(--text-primary)]">{assessmentQuestion.question}</h3>
                      <div className="mt-4 grid gap-2.5" role="group" aria-label="Answer options">
                        {assessmentQuestion.options.map((option, index) => (
                          <QuizOption
                            key={`${assessmentQuestion.id}-${index}`}
                            index={index}
                            selected={assessmentAnswers[assessmentQuestion.id] === option}
                            onSelect={() => setAssessmentAnswers((current) => ({ ...current, [assessmentQuestion.id]: option }))}
                            disabled={submittingAssessment}
                          >
                            {option}
                          </QuizOption>
                        ))}
                      </div>
                    </QuestionStage>
                  ) : null}

                  <div className="mt-5 flex flex-wrap justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => goToAssessmentQuestion(assessmentQuestionIndex - 1)}
                      disabled={assessmentQuestionIndex === 0 || submittingAssessment}
                      className="btn-secondary"
                    >
                      <ChevronLeft size={16} /> Previous
                    </button>
                    {assessmentQuestionIndex < assessment.questions.length - 1 ? (
                      <button
                        type="button"
                        onClick={() => goToAssessmentQuestion(assessmentQuestionIndex + 1)}
                        disabled={!assessmentAnswers[assessmentQuestion?.id] || submittingAssessment}
                        className="btn-primary"
                      >
                        Next question <ChevronRight size={16} />
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={handleSubmitAssessment}
                        disabled={!assessmentAnswers[assessmentQuestion?.id] || submittingAssessment}
                        className="btn-primary"
                      >
                        <Trophy size={16} /> {submittingAssessment ? 'Checking answers...' : 'Finish test'}
                      </button>
                    )}
                  </div>
                </div>
              ) : null}

              {assessmentResult ? (
                <motion.div
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="space-y-5"
                >
                  <div
                    className="relative overflow-hidden rounded-2xl border p-5 sm:p-6"
                    style={{ borderColor: 'rgba(var(--brand-green-rgb), 0.3)', background: 'rgba(var(--brand-green-rgb), 0.1)' }}
                  >
                    {assessmentResult.passed ? <Confetti /> : null}
                    <div className="relative z-[1] flex flex-wrap items-center gap-4 sm:gap-6">
                      <ScoreRing percent={assessmentResult.percentage} passed={assessmentResult.passed} size={112} />
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-bold uppercase tracking-[0.16em] text-[var(--brand-green)]">Assessment complete</p>
                        <h3 className="mt-1 text-2xl font-extrabold text-[var(--text-primary)]">
                          {assessmentResult.score}/{assessmentResult.total} correct · {assessmentResult.percentage}%
                        </h3>
                        <p className="mt-1 text-sm text-[var(--text-secondary)]">
                          {assessmentResult.passed ? 'Great progress — you passed this practice test.' : 'Good start. Review the explanations and strengthen the skills below.'}
                        </p>
                      </div>
                      {Number(assessmentResult.xp_awarded) > 0 ? (
                      <motion.div
                        initial={{ scale: 0.6, rotate: -12 }}
                        animate={{ scale: 1, rotate: 0 }}
                        transition={{ type: 'spring', stiffness: 180, damping: 12 }}
                        className="flex items-center gap-2 rounded-full bg-[var(--surface-elevated)] px-4 py-2 font-extrabold text-[var(--brand-orange)] shadow-sm"
                      >
                        <Trophy size={18} /> +{assessmentResult.xp_awarded} XP
                      </motion.div>
                      ) : null}
                    </div>
                  </div>

                  <div className="rounded-2xl border border-[var(--border-soft)] bg-[var(--surface)] p-4 sm:p-5">
                    <h3 className="font-bold text-[var(--text-primary)]">Your skills graph</h3>
                    <p className="mt-1 text-xs text-[var(--text-secondary)]">Compare your test score with the estimated frequency of each skill in relevant roles.</p>
                    <div className="mt-5 space-y-4">
                      {assessmentResult.skills.map((skill) => (
                        <div key={skill.skill_name} className="rounded-xl bg-[var(--surface-elevated)] p-3">
                          <p className="mb-2 text-sm font-bold text-[var(--text-primary)]">{skill.skill_name}</p>
                          {[
                            { label: 'Test score', value: skill.percentage, color: 'bg-[var(--brand-blue)]' },
                            { label: 'Industry use', value: skill.market_usage_percent ?? 0, color: 'bg-[var(--brand-orange)]' },
                          ].map((bar) => (
                            <div key={bar.label} className="mt-2 grid grid-cols-[5.5rem_1fr_2.5rem] items-center gap-2 text-xs">
                              <span className="text-[var(--text-secondary)]">{bar.label}</span>
                              <div className="h-2.5 overflow-hidden rounded-full bg-[var(--surface-strong)]">
                                <motion.div
                                  initial={{ width: 0 }}
                                  animate={{ width: `${bar.value}%` }}
                                  transition={{ duration: 0.7 }}
                                  className={`h-full rounded-full ${bar.color}`}
                                />
                              </div>
                              <span className="text-right font-bold text-[var(--text-primary)]">{bar.value}%</span>
                            </div>
                          ))}
                        </div>
                      ))}
                    </div>
                    <p className="mt-1 text-xs leading-5 text-[var(--text-muted)]">Industry-use percentages are directional AI estimates, not official market statistics or a guarantee of interview outcomes.</p>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2">
                    {assessmentResult.skills.map((skill) => (
                      <div key={skill.skill_name} className="rounded-2xl border border-[var(--border-soft)] bg-[var(--surface)] p-4">
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <h4 className="font-bold text-[var(--text-primary)]">{skill.skill_name}</h4>
                            <p className="mt-1 text-xs text-[var(--text-secondary)]">{skill.score}/{skill.total} correct · Interview importance: {skill.interview_importance}</p>
                          </div>
                          <span className={`rounded-full px-2.5 py-1 text-xs font-bold ${
                            skill.percentage >= 80
                              ? 'bg-[var(--brand-green)]/15 text-[var(--brand-green)]'
                              : skill.percentage >= 60
                                ? 'bg-[var(--brand-orange)]/15 text-[var(--brand-orange)]'
                                : 'bg-red-500/10 text-red-500'
                          }`}>
                            {skill.percentage}% · {skill.level}
                          </span>
                        </div>
                        <div className="mt-3 h-2 overflow-hidden rounded-full bg-[var(--surface-elevated)]">
                          <motion.div
                            initial={{ width: 0 }}
                            animate={{ width: `${skill.percentage}%` }}
                            transition={{ duration: 0.7 }}
                            className={`h-full rounded-full ${skill.percentage >= 80 ? 'bg-[var(--brand-green)]' : skill.percentage >= 60 ? 'bg-[var(--brand-orange)]' : 'bg-red-500'}`}
                          />
                        </div>
                        <p className="mt-2 text-xs leading-5 text-[var(--text-muted)]">
                          Industry usage estimate: {skill.market_usage_percent ?? 'N/A'}%{skill.importance_reason ? ` · ${skill.importance_reason}` : ''}
                        </p>
                      </div>
                    ))}
                  </div>

                  {assessmentResult.skills.some((skill) => skill.percentage < 80) || skillGaps.length ? (
                    <button
                      type="button"
                      onClick={handleRoadmapFromResults}
                      disabled={addingWeakSkillsToRoadmap}
                      className="btn-primary w-full justify-center py-3"
                    >
                      <TrendingUp size={18} />
                      {addingWeakSkillsToRoadmap ? 'Building your skill roadmap...' : 'Build a roadmap for weak and missing skills'}
                      <ArrowRight size={18} />
                    </button>
                  ) : (
                    <div className="rounded-2xl bg-[var(--brand-green)]/10 p-4 text-sm font-semibold text-[var(--brand-green)]">
                      Excellent work — all tested skills reached the professional benchmark. Keep practicing to stay interview-ready.
                    </div>
                  )}

                  <details className="rounded-2xl border border-[var(--border-soft)] bg-[var(--surface)] p-4">
                    <summary className="cursor-pointer font-bold text-[var(--text-primary)]">Review answers and explanations</summary>
                    <div className="mt-4 space-y-3">
                      {assessmentResult.questions.map((question, index) => (
                        <div key={question.id} className="rounded-xl bg-[var(--surface-elevated)] p-4">
                          <p className="text-xs font-bold text-[var(--brand-blue)]">{question.skill_name} · Question {index + 1}</p>
                          <p className="mt-1 font-semibold text-[var(--text-primary)]">{question.question}</p>
                          <p className={`mt-2 text-sm ${question.is_correct ? 'text-[var(--brand-green)]' : 'text-red-500'}`}>
                            Your answer: {question.selected_answer}
                          </p>
                          {!question.is_correct ? <p className="mt-1 text-sm text-[var(--text-secondary)]">Correct answer: {question.correct_answer}</p> : null}
                          <p className="mt-2 text-sm leading-6 text-[var(--text-secondary)]">{question.explanation}</p>
                        </div>
                      ))}
                    </div>
                  </details>
                </motion.div>
              ) : null}
            </SectionCard>
          </motion.div>

          <motion.div variants={fadeUp} className="flex flex-col sm:flex-row gap-4 pt-4">
            <button type="button" onClick={handleGenerateRoadmap} disabled={generating} className="btn-primary flex-1 py-4 text-lg shadow-lg shadow-[var(--brand-orange)]/20 hover:scale-[1.02] transition-transform">
              <span>{generating ? 'Building Your Roadmap...' : 'Generate Learning Roadmap'}</span>
              <ArrowRight size={20} />
            </button>
            <button type="button" onClick={handleStartOver} className="btn-secondary px-8">
              Start Over
            </button>
          </motion.div>
        </motion.div>
      )}
    </PageContainer>
  )
}

export default AnalyzePage
