import { useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Upload, Briefcase, Sparkles, AlertCircle, ArrowRight, FileCheck, Target, CheckCircle2, TrendingUp } from 'lucide-react'
import toast from 'react-hot-toast'
import { skillGapAPI, roadmapAPI } from '../services/api'
import { LoadingScreen, PageContainer, PageIntro, SectionCard } from '../components/AppShell'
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

const AnalyzePage = () => {
  const { language } = useLearningLanguage()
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
  const navigate = useNavigate()

  const handleFileChange = (event) => {
    const file = event.target.files[0]
    if (file && file.type === 'application/pdf') {
      setResume(file)
    } else {
      toast.error('Please upload a PDF file')
    }
  }

  const handleAnalyze = async (event) => {
    event.preventDefault()

    if (!resume) {
      toast.error('Please upload your resume')
      return
    }

    setAnalyzing(true)

    try {
      const formData = new FormData()
      formData.append('resume', resume)
      formData.append('target_role', targetRole)
      formData.append('job_description', jobDescription)
      formData.append('language', language.queryLabel)

      const { data } = await skillGapAPI.analyze(formData)
      setAnalysis(data)
      toast.success('Analysis complete!')
    } catch (error) {
      toast.error(error.response?.data?.message || 'Analysis failed')
    } finally {
      setAnalyzing(false)
    }
  }

  const handleGenerateRoadmap = async () => {
    if (!analysis) return

    setGenerating(true)

    try {
      const { data } = await roadmapAPI.generate({
        target_role: targetRole,
        job_description: jobDescription,
        skill_gaps: analysis.skill_gaps,
        current_skills: analysis.current_skills,
        language: language.queryLabel,
      })

      toast.success('Roadmap generated!')
      navigate(`/roadmap/${data.id}`)
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to generate roadmap')
    } finally {
      setGenerating(false)
    }
  }

  const currentSkills = Array.isArray(analysis?.current_skills) ? analysis.current_skills : []
  const skillGaps = Array.isArray(analysis?.skill_gaps) ? analysis.skill_gaps : []
  const totalSkills = currentSkills.length + skillGaps.length
  const skillCoverage = totalSkills ? Math.round((currentSkills.length / totalSkills) * 100) : 0

  if (analyzing && !analysis) {
    return <LoadingScreen label="Analyzing your resume and role targets..." />
  }

  return (
    <PageContainer narrow>
      <PageIntro
        eyebrow="Skill Gap Analysis"
        title="Turn a resume into a learning plan"
        description={`Upload your resume, define your target role, and generate a customized roadmap for ${language.label}-based preparation.`}
        actions={<LanguageSwitcher />}
      />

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
          </motion.div>

          <motion.div variants={fadeUp}>
            <SectionCard>
              <div className="mb-4 flex items-center justify-between">
                <label className="block text-lg font-bold">Job Description <span className="text-xs font-normal text-[var(--text-muted)]">(Optional but recommended)</span></label>
              </div>
              <textarea
                data-tour="analyze-description"
                value={jobDescription}
                onChange={(event) => setJobDescription(event.target.value)}
                className="input-field min-h-[160px] resize-none bg-[var(--surface)]"
                placeholder="Paste the target job description here. This helps our AI provide much more accurate skill gap analysis..."
              />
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
                    <span className="text-3xl font-extrabold">{skillCoverage}%</span>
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
                  <div className="flex flex-wrap gap-2">
                    {skillGaps.length ? skillGaps.map((skill, index) => (
                      <motion.span
                        key={skill}
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: index * 0.05 }}
                        className="inline-flex items-center gap-1.5 rounded-full border border-[var(--brand-orange)]/20 bg-[var(--brand-orange)]/15 px-3 py-1.5 text-sm font-semibold text-[var(--text-primary)] shadow-sm"
                      >
                        <Target size={14} className="text-[var(--brand-orange)]" />
                        {skill}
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

          <motion.div variants={fadeUp} className="flex flex-col sm:flex-row gap-4 pt-4">
            <button type="button" onClick={handleGenerateRoadmap} disabled={generating} className="btn-primary flex-1 py-4 text-lg shadow-lg shadow-[var(--brand-orange)]/20 hover:scale-[1.02] transition-transform">
              <span>{generating ? 'Building Your Roadmap...' : 'Generate Learning Roadmap'}</span>
              <ArrowRight size={20} />
            </button>
            <button type="button" onClick={() => setAnalysis(null)} className="btn-secondary px-8">
              Start Over
            </button>
          </motion.div>
        </motion.div>
      )}
    </PageContainer>
  )
}

export default AnalyzePage
