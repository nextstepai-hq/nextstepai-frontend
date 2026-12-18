import { forwardRef, memo, useEffect, useImperativeHandle, useRef, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import {
  AlertTriangle, ArrowUp, Briefcase, Check, Code2, Compass, Copy, FileText, Map, MessageSquare,
  Pencil, RotateCcw, Sparkles, Target, Trash2, TrendingUp,
} from 'lucide-react'
import Markdown, { copyText } from './Markdown'

export const MAX_MESSAGE_CHARS = 4000

/* Honest stage labels: each one maps to a real server event. */
export const STAGE_LABELS = {
  sending: 'Sending your question',
  context: 'Reviewing your learning progress',
  writing: 'Preparing your answer',
}

export const CopilotAvatar = ({ size = 'md', active = false }) => (
  <span className={`copilot-orb copilot-orb--${size} ${active ? 'is-active' : ''}`} aria-hidden="true">
    <Sparkles size={size === 'lg' ? 26 : size === 'sm' ? 13 : 17} />
  </span>
)

export const ThinkingIndicator = ({ stage }) => (
  <div className="flex items-start gap-3" role="status" aria-live="polite">
    <CopilotAvatar size="sm" active />
    <div className="copilot-bubble copilot-bubble--assistant flex items-center gap-3 !py-3">
      <span className="copilot-dots" aria-hidden="true"><i /><i /><i /></span>
      <AnimatePresence mode="wait" initial={false}>
        <motion.span
          key={stage}
          initial={{ opacity: 0, y: 4 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -4 }}
          className="text-sm font-semibold text-[var(--text-secondary)]"
        >
          {STAGE_LABELS[stage] || STAGE_LABELS.sending}…
        </motion.span>
      </AnimatePresence>
    </div>
  </div>
)

const CopyButton = ({ text }) => {
  const [copied, setCopied] = useState(false)
  return (
    <button
      type="button"
      className="copilot-msg-action"
      onClick={async () => {
        if (await copyText(text)) {
          setCopied(true)
          setTimeout(() => setCopied(false), 1600)
        }
      }}
      aria-label={copied ? 'Response copied' : 'Copy response'}
    >
      {copied ? <Check size={14} /> : <Copy size={14} />}
      <span>{copied ? 'Copied' : 'Copy'}</span>
    </button>
  )
}

export const MessageBubble = memo(({ message, onRetry, onEdit, disabled }) => {
  const reduceMotion = useReducedMotion()
  const isUser = message.role === 'user'
  const motionProps = reduceMotion ? {} : { initial: { opacity: 0, y: 10 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.25, ease: 'easeOut' } }

  if (isUser) {
    return (
      <motion.div {...motionProps} className="flex flex-col items-end gap-1.5">
        <div className={`copilot-bubble copilot-bubble--user ${message.status === 'error' ? 'is-failed' : ''}`}>
          <p className="whitespace-pre-wrap break-words">{message.content}</p>
        </div>
        {message.status === 'error' ? (
          <div className="flex max-w-[min(42rem,92%)] flex-wrap items-center justify-end gap-2 text-sm" role="alert">
            <span className="inline-flex items-center gap-1.5 font-semibold copilot-error-text">
              <AlertTriangle size={14} /> {message.error || 'Not sent.'}
            </span>
            {message.retryable !== false ? (
              <button type="button" className="copilot-msg-action" onClick={() => onRetry(message)} disabled={disabled}>
                <RotateCcw size={14} /> <span>Retry</span>
              </button>
            ) : null}
            <button type="button" className="copilot-msg-action" onClick={() => onEdit(message)} disabled={disabled}>
              <Pencil size={14} /> <span>Edit</span>
            </button>
          </div>
        ) : null}
      </motion.div>
    )
  }

  const streaming = message.status === 'streaming'
  return (
    <motion.div {...motionProps} className="flex items-start gap-3">
      <CopilotAvatar size="sm" active={streaming} />
      <div className="min-w-0 flex-1">
        <div className="copilot-bubble copilot-bubble--assistant">
          <div className={`copilot-prose ${streaming ? 'is-streaming' : ''}`}>
            <Markdown text={message.content} />
          </div>
        </div>
        {!streaming && message.content ? (
          <div className="mt-1.5 flex gap-1 pl-1">
            <CopyButton text={message.content} />
          </div>
        ) : null}
      </div>
    </motion.div>
  )
})
MessageBubble.displayName = 'MessageBubble'

/* ---------- welcome ---------- */

export const buildSuggestions = (learner) => {
  const goal = learner?.career_goal
  const skill = learner?.next_skill
  return [
    { icon: TrendingUp, tone: 'blue', label: 'Analyze my career progress', prompt: 'Analyze my career progress so far. What am I doing well, and what should I improve next?' },
    { icon: Compass, tone: 'orange', label: 'What should I learn next?', prompt: 'What should I learn next, based on my roadmap and progress?' },
    { icon: Map, tone: 'lilac', label: 'Explain my roadmap', prompt: 'Explain my roadmap: what each step is for and where I am right now.' },
    {
      icon: Briefcase, tone: 'green', label: 'Help me prepare for an interview',
      prompt: goal
        ? `Start a mock interview for a ${goal} role. Ask me one question at a time and give feedback on each answer.`
        : 'Help me prepare for a job interview. Ask me which role I am targeting, then start a mock interview one question at a time.',
    },
    {
      icon: Code2, tone: 'blue', label: 'Practice coding with me',
      prompt: skill
        ? `Give me a small coding exercise on ${skill} at my level. Give hints only, not the full solution.`
        : 'Give me a small coding exercise at my level. Give hints only, not the full solution.',
    },
    { icon: FileText, tone: 'orange', label: 'Improve my resume', prompt: 'Help me improve my resume for my career goal. Tell me what you need from me first.' },
  ]
}

export const Welcome = ({ learner, configured, onPick, disabled, compact = false }) => {
  const reduceMotion = useReducedMotion()
  const name = learner?.first_name
  const suggestions = compact ? buildSuggestions(learner).slice(0, 4) : buildSuggestions(learner)
  const facts = [
    learner?.career_goal ? { icon: Target, label: 'Goal', value: learner.career_goal } : null,
    learner?.roadmap_progress_percent != null ? { icon: TrendingUp, label: 'Roadmap', value: `${learner.roadmap_progress_percent}% complete` } : null,
    learner?.next_step ? { icon: Compass, label: 'Next step', value: learner.next_step } : null,
  ].filter(Boolean)

  return (
    <div className={`mx-auto flex w-full max-w-3xl flex-col items-center px-1 text-center ${compact ? 'py-3' : 'py-6 sm:py-10'}`}>
      <motion.div initial={reduceMotion ? false : { scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: 'spring', stiffness: 220, damping: 18 }}>
        <CopilotAvatar size={compact ? undefined : 'lg'} active />
      </motion.div>
      <motion.h2 initial={reduceMotion ? false : { opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.08 }} className={`mt-4 font-extrabold tracking-tight ${compact ? 'text-xl' : 'text-2xl sm:text-3xl'}`}>
        {name ? `Hi ${name}, I'm your Career Copilot` : "Hi! I'm your NextStep AI Career Copilot"}
      </motion.h2>
      <motion.p initial={reduceMotion ? false : { opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.14 }} className={`mt-2 max-w-xl text-[var(--text-secondary)] ${compact ? 'text-sm' : ''}`}>
        {learner?.career_goal
          ? `I'm here to help you learn, close your skill gaps, and move closer to becoming a ${learner.career_goal}.`
          : "I'm here to help you learn, improve your skills, and move closer to your career goals."}
      </motion.p>

      {facts.length ? (
        <div className="mt-5 flex flex-wrap justify-center gap-2">
          {facts.map((fact, index) => (
            <motion.span
              key={fact.label}
              initial={reduceMotion ? false : { opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 + index * 0.06 }}
              className="copilot-fact"
            >
              <fact.icon size={14} /> <span className="text-[var(--text-muted)]">{fact.label}:</span> {fact.value}
            </motion.span>
          ))}
        </div>
      ) : learner && !learner.has_roadmap ? (
        <p className="mt-4 text-sm text-[var(--text-muted)]">
          Tip: run a skill-gap analysis on the Analyze page and I can coach you on your personal roadmap.
        </p>
      ) : null}

      {configured === false ? (
        <div className="mt-6 flex items-start gap-2 rounded-2xl border border-[var(--border-soft)] bg-[var(--surface-strong)] px-4 py-3 text-left text-sm" role="alert">
          <AlertTriangle size={16} className="mt-0.5 shrink-0 text-[var(--brand-orange)]" />
          The Career Copilot has not been configured on the server yet, so it cannot answer messages right now.
        </div>
      ) : null}

      <div className={`grid w-full gap-3 ${compact ? 'mt-5 grid-cols-1 min-[380px]:grid-cols-2 copilot-suggestions--compact' : 'mt-7 sm:grid-cols-2 lg:grid-cols-3'}`}>
        {suggestions.map((item, index) => (
          <motion.button
            key={item.label}
            type="button"
            onClick={() => onPick(item.prompt)}
            disabled={disabled}
            initial={reduceMotion ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.25 + index * 0.05, duration: 0.3 }}
            className="copilot-suggestion"
          >
            <span className={`copilot-suggestion__icon ns-tint-${item.tone}`}><item.icon size={17} /></span>
            <span className="font-bold">{item.label}</span>
          </motion.button>
        ))}
      </div>
    </div>
  )
}

/* ---------- composer ---------- */

export const Composer = forwardRef(({ value, onChange, onSend, busy, disabled }, ref) => {
  const textareaRef = useRef(null)
  useImperativeHandle(ref, () => ({ focus: () => textareaRef.current?.focus() }))

  useEffect(() => {
    const el = textareaRef.current
    if (!el) return
    el.style.height = 'auto'
    el.style.height = `${Math.min(el.scrollHeight, 200)}px`
  }, [value])

  const trimmed = value.trim()
  const tooLong = value.length > MAX_MESSAGE_CHARS
  const canSend = !busy && !disabled && trimmed.length > 0 && !tooLong

  return (
    <form
      className="copilot-composer"
      onSubmit={(event) => {
        event.preventDefault()
        if (canSend) onSend(trimmed)
      }}
    >
      <label htmlFor="copilot-input" className="sr-only">Message the Career Copilot</label>
      <textarea
        id="copilot-input"
        ref={textareaRef}
        rows={1}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
            event.preventDefault()
            if (canSend) onSend(trimmed)
          }
        }}
        placeholder={disabled ? 'The copilot is unavailable right now' : 'Ask about your roadmap, a concept, an interview…'}
        disabled={disabled}
        aria-describedby="copilot-input-hint"
        className="copilot-composer__input"
      />
      <div className="flex items-center justify-between gap-3 px-1">
        <span id="copilot-input-hint" className={`text-xs ${tooLong ? 'font-bold copilot-error-text' : 'text-[var(--text-muted)]'}`}>
          {tooLong
            ? `${value.length}/${MAX_MESSAGE_CHARS} characters: please shorten your message`
            : <><span className="hidden sm:inline">Enter to send · Shift + Enter for a new line</span>{value.length > MAX_MESSAGE_CHARS * 0.8 ? ` · ${value.length}/${MAX_MESSAGE_CHARS}` : ''}</>}
        </span>
        <button type="submit" className="copilot-send" disabled={!canSend} aria-label={busy ? 'Waiting for the reply' : 'Send message'}>
          {busy ? <span className="copilot-spinner" aria-hidden="true" /> : <ArrowUp size={18} />}
        </button>
      </div>
    </form>
  )
})
Composer.displayName = 'Composer'

/* ---------- conversation list ---------- */

const relativeDate = (value) => {
  if (!value) return ''
  const date = new Date(value)
  const diffDays = Math.floor((Date.now() - date.getTime()) / 86400000)
  if (diffDays <= 0) return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
  if (diffDays === 1) return 'Yesterday'
  if (diffDays < 7) return date.toLocaleDateString([], { weekday: 'long' })
  return date.toLocaleDateString([], { day: 'numeric', month: 'short' })
}

export const ConversationList = ({ conversations, activeId, loading, error, hasMore, onLoadMore, onSelect, onDelete, onRetry, disabled }) => {
  const reduceMotion = useReducedMotion()
  if (loading && !conversations.length) {
    return (
      <div className="space-y-2 p-1" aria-busy="true">
        {[0, 1, 2, 3].map((i) => <div key={i} className="ns-skeleton h-12 rounded-xl" />)}
      </div>
    )
  }
  if (error && !conversations.length) {
    return (
      <div className="p-3 text-sm text-[var(--text-secondary)]">
        {error} <button type="button" className="font-bold text-[var(--brand-blue)] underline" onClick={onRetry}>Retry</button>
      </div>
    )
  }
  if (!conversations.length) {
    return (
      <div className="flex flex-col items-center gap-2 px-3 py-8 text-center text-sm text-[var(--text-muted)]">
        <MessageSquare size={20} />
        Your conversations will appear here.
      </div>
    )
  }
  return (
    <ul className="space-y-1">
      <AnimatePresence initial={false}>
        {conversations.map((conversation) => {
          const active = conversation.id === activeId
          return (
            <motion.li
              key={conversation.id}
              layout={!reduceMotion}
              initial={reduceMotion ? false : { opacity: 0, x: -8 }}
              animate={{ opacity: 1, x: 0 }}
              exit={reduceMotion ? undefined : { opacity: 0, x: -8 }}
              className={`copilot-history-item ${active ? 'is-active' : ''}`}
            >
              <button
                type="button"
                className="min-w-0 flex-1 text-left"
                onClick={() => onSelect(conversation.id)}
                disabled={disabled}
                aria-current={active ? 'true' : undefined}
              >
                <span className="block truncate text-sm font-semibold">{conversation.title || 'Conversation'}</span>
                <span className="block text-xs text-[var(--text-muted)]">{relativeDate(conversation.last_message_at)}</span>
              </button>
              <button
                type="button"
                className="copilot-history-item__delete"
                onClick={() => onDelete(conversation)}
                disabled={disabled}
                aria-label={`Delete conversation: ${conversation.title}`}
              >
                <Trash2 size={14} />
              </button>
            </motion.li>
          )
        })}
      </AnimatePresence>
      {hasMore ? (
        <li>
          <button type="button" onClick={onLoadMore} disabled={loading} className="w-full rounded-xl px-3 py-2 text-sm font-bold text-[var(--brand-blue)] hover:bg-[var(--surface-strong)]">
            {loading ? 'Loading…' : 'Load older conversations'}
          </button>
        </li>
      ) : null}
    </ul>
  )
}
