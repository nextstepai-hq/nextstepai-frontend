import { useCallback, useEffect, useRef, useState } from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import { ChevronLeft, ChevronRight, Trophy, X, Sparkles, RotateCcw, Zap } from 'lucide-react'
import toast from 'react-hot-toast'
import { progressAPI, quizAPI } from '../services/api'
import ElapsedTime from './ElapsedTime'
import { Confetti, QuestionStage, QuizOption, QuizProgress, ReviewList, ScoreRing, useQuizHotkeys } from './quiz/QuizKit'

const PASS_MARK = 70

const QuizModal = ({ video, skillName, progressId, roadmapId, nodeId, onClose, onSuccess }) => {
  const reduceMotion = useReducedMotion()
  const [loading, setLoading] = useState(true)
  const [loadStartedAt] = useState(() => Date.now())
  const [quiz, setQuiz] = useState(null)
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0)
  const [direction, setDirection] = useState(1)
  const [answers, setAnswers] = useState({})
  const [submitting, setSubmitting] = useState(false)
  const [results, setResults] = useState(null)
  const dialogRef = useRef(null)

  useEffect(() => {
    const fetchQuiz = async () => {
      setLoading(true)
      try {
        const { data } = await quizAPI.get({
          video_id: video.video_id,
          video_title: video.title,
          skill_name: skillName,
        })
        setQuiz(data.data)
      } catch (error) {
        toast.error('Failed to load quiz. Please try again.')
        onClose()
      } finally {
        setLoading(false)
      }
    }

    fetchQuiz()
  }, [video.video_id, video.title, skillName, onClose])

  // Escape closes the dialog, but never mid-quiz where answers would be lost.
  const answeredCount = Object.keys(answers).length
  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === 'Escape' && !submitting && (results || answeredCount === 0)) onClose()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [onClose, submitting, results, answeredCount])

  useEffect(() => {
    dialogRef.current?.focus()
  }, [])

  const questions = quiz?.questions || []
  const question = questions[currentQuestionIndex]
  const isLast = currentQuestionIndex === questions.length - 1
  const currentAnswered = Boolean(answers[currentQuestionIndex])

  const handleSelectOption = useCallback((option) => {
    setAnswers((currentAnswers) => ({ ...currentAnswers, [currentQuestionIndex]: option }))
  }, [currentQuestionIndex])

  const goTo = (index) => {
    setDirection(index > currentQuestionIndex ? 1 : -1)
    setCurrentQuestionIndex(index)
  }

  const handleNext = () => {
    if (currentQuestionIndex < questions.length - 1) goTo(currentQuestionIndex + 1)
  }

  const handlePrevious = () => {
    if (currentQuestionIndex > 0) goTo(currentQuestionIndex - 1)
  }

  const handleSubmit = async () => {
    if (Object.keys(answers).length < questions.length) {
      toast.error('Please answer all questions first!')
      return
    }

    setSubmitting(true)
    try {
      let effectiveProgressId = progressId
      if (!effectiveProgressId && roadmapId) {
        const { data: progressData } = await progressAPI.start({ roadmap_id: roadmapId })
        effectiveProgressId = progressData.data?._id || progressData.data?.id || null
      }
      if (!effectiveProgressId) {
        toast.error('Start this roadmap skill before submitting the quiz.')
        return
      }

      const { data } = await quizAPI.submit({
        quiz_id: quiz.id,
        answers: questions.map((_, index) => answers[index] ?? ''),
        progress_id: effectiveProgressId,
        roadmap_id: roadmapId,
        node_id: nodeId,
      })
      setResults(data.data)
      if (data.data.passed) {
        onSuccess()
      }
    } catch (error) {
      toast.error('Failed to submit quiz')
    } finally {
      setSubmitting(false)
    }
  }

  useQuizHotkeys({
    enabled: Boolean(question) && !results && !submitting,
    optionCount: question?.options?.length || 0,
    onPick: (index) => handleSelectOption(question.options[index]),
    onNext: () => {
      if (!currentAnswered) return
      if (isLast) handleSubmit()
      else handleNext()
    },
  })

  const xpAwarded = Number(results?.xp_awarded) || 0

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-3 backdrop-blur-sm sm:p-4">
      <motion.div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-label={skillName ? `${skillName} quiz` : 'Quiz'}
        tabIndex={-1}
        initial={reduceMotion ? false : { opacity: 0, y: 18, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
        className="glass-card relative max-h-[92vh] w-full max-w-2xl overflow-y-auto overflow-x-hidden focus:outline-none"
      >
        <button
          type="button"
          onClick={onClose}
          disabled={submitting}
          className="absolute right-3 top-3 z-10 flex h-10 w-10 items-center justify-center rounded-full text-[var(--text-muted)] transition hover:bg-[var(--surface)] hover:text-[var(--text-primary)]"
          aria-label="Close quiz"
        >
          <X size={20} />
        </button>

        {loading ? (
          <div className="py-12 text-center" role="status">
            <div className="quiz-prep" aria-hidden="true"><span /><span /><span /><span /></div>
            <p className="mt-6 text-base font-bold text-[var(--text-primary)]">Preparing your quiz</p>
            <p className="mt-1 text-sm text-[var(--text-secondary)]">
              Writing questions about {skillName || 'this lesson'} · <ElapsedTime startedAt={loadStartedAt} running={loading} />
            </p>
          </div>
        ) : !results && question ? (
          <div className="space-y-6">
            <div className="pr-10">
              <div className="mb-3 flex items-center justify-between gap-3">
                <span className="eyebrow">{skillName || 'Quiz'}</span>
                <span className="text-xs font-bold text-[var(--text-secondary)]">
                  {currentQuestionIndex + 1} / {questions.length}
                </span>
              </div>
              <QuizProgress total={questions.length} current={currentQuestionIndex} isAnswered={(i) => Boolean(answers[i])} />
            </div>

            <QuestionStage stageKey={currentQuestionIndex} direction={direction} className="space-y-5">
              <h2 className="text-xl font-bold leading-snug sm:text-2xl">{question.question}</h2>
              <div className="space-y-3" role="group" aria-label="Answer options">
                {question.options.map((option, index) => (
                  <QuizOption
                    key={`${currentQuestionIndex}-${option}`}
                    index={index}
                    selected={answers[currentQuestionIndex] === option}
                    onSelect={() => handleSelectOption(option)}
                    disabled={submitting}
                  >
                    {option}
                  </QuizOption>
                ))}
              </div>
            </QuestionStage>

            <div className="flex items-center justify-between gap-3 border-t border-[var(--border-soft)] pt-5">
              <button
                type="button"
                onClick={handlePrevious}
                disabled={currentQuestionIndex === 0 || submitting}
                className="btn-secondary disabled:opacity-40"
              >
                <ChevronLeft size={16} />
                <span className="hidden sm:inline">Previous</span>
              </button>
              <p className="hidden text-xs text-[var(--text-muted)] md:block">
                Tip: press A–{String.fromCharCode(64 + question.options.length)} to answer, Enter to continue
              </p>
              {!isLast ? (
                <button type="button" onClick={handleNext} disabled={!currentAnswered} className="btn-primary disabled:opacity-50">
                  <span>Next</span>
                  <ChevronRight size={16} />
                </button>
              ) : (
                <button type="button" onClick={handleSubmit} disabled={submitting || !currentAnswered} className="btn-primary disabled:opacity-50">
                  {submitting ? (
                    <>
                      <span className="copilot-spinner" aria-hidden="true" />
                      <span>Checking answers...</span>
                    </>
                  ) : (
                    <>
                      <Sparkles size={16} />
                      <span>Finish quiz</span>
                    </>
                  )}
                </button>
              )}
            </div>
          </div>
        ) : results ? (
          <div className="relative py-2 text-center">
            {results.passed ? <Confetti /> : null}

            <div className="relative z-[1]">
              <motion.div
                initial={reduceMotion ? false : { scale: 0.7, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ type: 'spring', stiffness: 220, damping: 16 }}
                className="mx-auto w-fit"
              >
                <ScoreRing percent={results.percentage} passed={results.passed} passMark={PASS_MARK} />
              </motion.div>

              <motion.div
                initial={reduceMotion ? false : { opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.35, duration: 0.4 }}
              >
                <h2 className="mt-5 flex items-center justify-center gap-2 text-2xl font-extrabold sm:text-3xl">
                  {results.passed ? <Trophy size={26} style={{ color: 'var(--brand-orange)' }} aria-hidden="true" /> : <RotateCcw size={24} style={{ color: 'var(--brand-orange)' }} aria-hidden="true" />}
                  {results.passed ? 'Congratulations!' : 'So close, keep going!'}
                </h2>
                <p className="mt-2 text-base text-[var(--text-secondary)]">
                  You got <span className="font-bold text-[var(--text-primary)]">{results.score} of {results.total}</span> right
                </p>

                {xpAwarded > 0 ? (
                  <motion.span
                    initial={reduceMotion ? false : { scale: 0.5, rotate: -10, opacity: 0 }}
                    animate={{ scale: 1, rotate: 0, opacity: 1 }}
                    transition={{ type: 'spring', stiffness: 260, damping: 12, delay: 0.7 }}
                    className="quiz-xp mt-4"
                  >
                    <Zap size={16} aria-hidden="true" /> +{xpAwarded} XP
                  </motion.span>
                ) : null}

                <div className={`quiz-result-note mt-5 ${results.passed ? 'is-pass' : 'is-retry'}`}>
                  {results.passed
                    ? 'You passed and unlocked the next module.'
                    : `You need at least ${PASS_MARK}% to pass. Review the video and try again. The explanations below show what to revisit.`}
                </div>
              </motion.div>

              <div className="mt-6 max-h-72 overflow-y-auto pr-1">
                <ReviewList results={results.results || []} />
              </div>

              <button type="button" onClick={onClose} className="btn-primary mt-6 w-full justify-center">
                {results.passed ? 'Back to roadmap' : 'Close quiz'}
              </button>
            </div>
          </div>
        ) : null}
      </motion.div>
    </div>
  )
}

export default QuizModal
