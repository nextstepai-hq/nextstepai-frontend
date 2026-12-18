import { useCallback, useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { ArrowDown, History, Maximize2, Plus, Trash2, X } from 'lucide-react'
import toast from 'react-hot-toast'
import { copilotAPI, streamCopilotReply } from '../../services/api'
import { ConfirmDialog, Drawer } from '../admin/AdminUI'
import {
  Composer, ConversationList, CopilotAvatar, MessageBubble, ThinkingIndicator, Welcome,
} from './CopilotParts'

const apiMessage = (error, fallback) =>
  error?.response?.data?.message || error?.message || fallback

const isConnectionDrop = (error) =>
  error?.code === 'stream_incomplete' || error?.name === 'TypeError'

let tempCounter = 0
const tempId = (prefix) => `${prefix}-${Date.now()}-${tempCounter++}`

/**
 * The Career Copilot chat. Used full-page (/copilot) and inside the floating
 * study-helper panel (variant="widget").
 */
const CopilotChat = ({ variant = 'page', initialConversationId = null, onClose, onExpand }) => {
  const reduceMotion = useReducedMotion()
  const isWidget = variant === 'widget'

  const [summary, setSummary] = useState(null) // { configured, learner }
  const [conversations, setConversations] = useState([])
  const [listPage, setListPage] = useState(1)
  const [listPages, setListPages] = useState(1)
  const [listLoading, setListLoading] = useState(true)
  const [listError, setListError] = useState('')

  const [activeId, setActiveId] = useState(null)
  const [messages, setMessages] = useState([])
  const [conversationLoading, setConversationLoading] = useState(false)

  const [input, setInput] = useState('')
  const [sending, setSending] = useState(false)
  const [stage, setStage] = useState(null)
  const [historyOpen, setHistoryOpen] = useState(false)
  const [confirmRequest, setConfirmRequest] = useState(null)
  const [deleting, setDeleting] = useState(false)
  const [showJump, setShowJump] = useState(false)

  const scrollRef = useRef(null)
  const composerRef = useRef(null)
  const stickToBottom = useRef(true)
  const sendingRef = useRef(false)
  const activeIdRef = useRef(null)
  const abortRef = useRef(null)

  useEffect(() => { activeIdRef.current = activeId }, [activeId])
  useEffect(() => () => abortRef.current?.abort(), [])

  /* ---------- data loading ---------- */

  useEffect(() => {
    copilotAPI.getSummary()
      .then(({ data }) => setSummary(data))
      .catch(() => setSummary({ configured: null, learner: null }))
  }, [])

  const loadConversations = useCallback(async (page = 1) => {
    setListLoading(true)
    setListError('')
    try {
      const { data } = await copilotAPI.getConversations({ page, per_page: 20 })
      setConversations((current) => (page === 1 ? data.data : [...current, ...data.data.filter((item) => !current.some((c) => c.id === item.id))]))
      setListPage(data.page)
      setListPages(data.pages)
      return data.data
    } catch (error) {
      setListError(apiMessage(error, 'Could not load conversations.'))
      return []
    } finally {
      setListLoading(false)
    }
  }, [])

  useEffect(() => { loadConversations(1) }, [loadConversations])

  const openConversation = useCallback(async (id) => {
    if (sendingRef.current) return
    setHistoryOpen(false)
    if (id === activeIdRef.current) return
    setActiveId(id)
    setMessages([])
    setConversationLoading(true)
    stickToBottom.current = true
    try {
      const { data } = await copilotAPI.getConversation(id)
      if (activeIdRef.current === id) setMessages(data.messages.map((message) => ({ ...message, status: 'done' })))
    } catch (error) {
      toast.error(apiMessage(error, 'Could not open this conversation.'))
      setActiveId(null)
    } finally {
      setConversationLoading(false)
    }
  }, [])

  useEffect(() => {
    if (initialConversationId && /^[a-f0-9]{24}$/i.test(initialConversationId)) openConversation(initialConversationId)
  }, [initialConversationId, openConversation])

  const startNewConversation = () => {
    if (sendingRef.current) return
    setActiveId(null)
    setMessages([])
    setHistoryOpen(false)
    stickToBottom.current = true
    composerRef.current?.focus()
  }

  /* ---------- scrolling ---------- */

  const scrollToBottom = useCallback((smooth = true) => {
    const el = scrollRef.current
    if (!el) return
    el.scrollTo({ top: el.scrollHeight, behavior: smooth && !reduceMotion ? 'smooth' : 'auto' })
  }, [reduceMotion])

  useEffect(() => {
    // Only follow the conversation; the welcome screen stays at the top.
    if (stickToBottom.current && messages.length) scrollToBottom(false)
  }, [messages, stage, scrollToBottom])

  const onScroll = () => {
    const el = scrollRef.current
    if (!el) return
    const distance = el.scrollHeight - el.scrollTop - el.clientHeight
    stickToBottom.current = distance < 80
    setShowJump(distance > 240)
  }

  /* ---------- sending ---------- */

  const upsertConversation = (conversation) => {
    setConversations((current) => [conversation, ...current.filter((item) => item.id !== conversation.id)])
  }

  /** After a dropped connection the server may still have saved the reply. */
  const recoverSavedReply = async (text, startedAt) => {
    try {
      const list = await loadConversations(1)
      const candidate = activeIdRef.current
        ? list.find((item) => item.id === activeIdRef.current)
        : list[0]
      if (!candidate || new Date(candidate.last_message_at).getTime() < startedAt - 5000) return false
      const { data } = await copilotAPI.getConversation(candidate.id)
      const saved = data.messages
      const lastUser = [...saved].reverse().find((message) => message.role === 'user')
      if (!lastUser || lastUser.content !== text || saved[saved.length - 1]?.role !== 'assistant') return false
      setActiveId(candidate.id)
      setMessages(saved.map((message) => ({ ...message, status: 'done' })))
      return true
    } catch {
      return false
    }
  }

  const sendMessage = async (raw) => {
    const text = raw.trim()
    if (!text || sendingRef.current) return
    sendingRef.current = true
    setSending(true)
    setStage('sending')
    stickToBottom.current = true

    const userTemp = { id: tempId('user'), role: 'user', content: text, status: 'pending' }
    const replyTemp = { id: tempId('reply'), role: 'assistant', content: '', status: 'waiting' }
    setMessages((current) => [...current, userTemp, replyTemp])
    setInput('')

    const controller = new AbortController()
    abortRef.current = controller
    const startedAt = Date.now()

    try {
      const result = await streamCopilotReply({
        message: text,
        conversationId: activeIdRef.current,
        signal: controller.signal,
        onEvent: (event) => {
          if (event.type === 'status') setStage(event.stage)
          if (event.type === 'delta') {
            setStage(null)
            setMessages((current) => current.map((message) => (
              message.id === replyTemp.id ? { ...message, content: message.content + event.text, status: 'streaming' } : message
            )))
          }
        },
      })
      setMessages((current) => current.map((message) => {
        if (message.id === userTemp.id) return { ...result.user_message, status: 'done' }
        if (message.id === replyTemp.id) return { ...result.message, status: 'done' }
        return message
      }))
      setActiveId(result.conversation.id)
      activeIdRef.current = result.conversation.id
      upsertConversation(result.conversation)
    } catch (error) {
      if (controller.signal.aborted) return
      if (isConnectionDrop(error) && await recoverSavedReply(text, startedAt)) return
      // Nothing was saved: drop the partial reply and keep the question for retry.
      setMessages((current) => current
        .filter((message) => message.id !== replyTemp.id)
        .map((message) => (message.id === userTemp.id
          ? {
              ...message,
              status: 'error',
              error: error?.name === 'TypeError' ? 'Network problem. Check your connection.' : apiMessage(error, 'The copilot could not answer.'),
              retryable: error?.retryable !== false,
            }
          : message)))
    } finally {
      sendingRef.current = false
      abortRef.current = null
      setSending(false)
      setStage(null)
    }
  }

  const retryMessage = (failed) => {
    setMessages((current) => current.filter((message) => message.id !== failed.id))
    sendMessage(failed.content)
  }

  const editMessage = (failed) => {
    setMessages((current) => current.filter((message) => message.id !== failed.id))
    setInput(failed.content)
    composerRef.current?.focus()
  }

  /* ---------- deleting ---------- */

  const askDelete = (conversation) => setConfirmRequest({
    title: 'Delete this conversation?',
    message: `"${conversation.title}" and all of its messages will be permanently deleted.`,
    confirmLabel: 'Delete conversation',
    tone: 'danger',
    conversation,
  })

  const confirmDelete = async () => {
    const { conversation } = confirmRequest
    setDeleting(true)
    try {
      await copilotAPI.deleteConversation(conversation.id)
      setConversations((current) => current.filter((item) => item.id !== conversation.id))
      if (activeIdRef.current === conversation.id) {
        setActiveId(null)
        setMessages([])
      }
      toast.success('Conversation deleted')
      setConfirmRequest(null)
    } catch (error) {
      toast.error(apiMessage(error, 'Could not delete the conversation.'))
    } finally {
      setDeleting(false)
    }
  }

  /* ---------- render ---------- */

  const configured = summary?.configured
  const activeConversation = conversations.find((item) => item.id === activeId)
  const lastMessage = messages[messages.length - 1]
  const waiting = sending && lastMessage?.status === 'waiting'
  const visibleMessages = messages.filter((message) => message.status !== 'waiting')

  const historyList = (
    <ConversationList
      conversations={conversations}
      activeId={activeId}
      loading={listLoading}
      error={listError}
      hasMore={listPage < listPages}
      onLoadMore={() => loadConversations(listPage + 1)}
      onSelect={openConversation}
      onDelete={askDelete}
      onRetry={() => loadConversations(1)}
      disabled={sending}
    />
  )

  const Heading = isWidget ? 'h2' : 'h1'

  const chat = (
    <section className={`copilot-chat ${isWidget ? 'copilot-chat--widget' : ''}`} aria-label="Career Copilot chat">
      <header className="copilot-chat__header">
        <div className="flex min-w-0 items-center gap-3">
          <CopilotAvatar active={sending} />
          <div className="min-w-0">
            <p className={`${isWidget ? 'block' : 'hidden sm:block'} whitespace-nowrap text-[0.68rem] font-extrabold uppercase tracking-[0.16em] text-[var(--text-muted)]`}>
              {isWidget ? 'Study helper' : 'NextStep AI'}
            </p>
            <Heading className="truncate text-base font-extrabold sm:text-lg">Career Copilot</Heading>
          </div>
          <span className={`copilot-status ${configured === false ? 'is-off' : sending ? 'is-busy' : ''}`}>
            <i aria-hidden="true" />
            <span className={isWidget ? 'sr-only' : 'sr-only sm:not-sr-only'}>{configured === false ? 'Not configured' : sending ? 'Thinking' : 'Online'}</span>
          </span>
        </div>
        <div className={`flex shrink-0 items-center ${isWidget ? 'gap-0' : 'gap-1'}`}>
          <button type="button" className={`copilot-icon-btn ${isWidget ? '' : 'lg:hidden'}`} onClick={() => setHistoryOpen(true)} aria-label="Open conversation history" title="History">
            <History size={18} />
          </button>
          {activeConversation && !isWidget ? (
            <button type="button" className="copilot-icon-btn" onClick={() => askDelete(activeConversation)} disabled={sending} aria-label="Delete this conversation" title="Delete conversation">
              <Trash2 size={17} />
            </button>
          ) : null}
          <button type="button" className="copilot-icon-btn" onClick={startNewConversation} disabled={sending || (!activeId && !messages.length)} aria-label="New conversation" title="New conversation">
            <Plus size={18} />
          </button>
          {isWidget && onExpand ? (
            <button type="button" className="copilot-icon-btn copilot-expand" onClick={() => onExpand(activeId)} disabled={sending} aria-label="Open full screen" title="Open full screen">
              <Maximize2 size={16} />
            </button>
          ) : null}
          {isWidget && onClose ? (
            <button type="button" className="copilot-icon-btn" onClick={onClose} aria-label="Close Career Copilot" title="Close">
              <X size={18} />
            </button>
          ) : null}
        </div>
      </header>

      <div ref={scrollRef} onScroll={onScroll} className="copilot-messages copilot-scroll" aria-live="off">
        {conversationLoading ? (
          <div className="mx-auto w-full max-w-3xl space-y-5 py-4" aria-busy="true" aria-label="Loading conversation">
            <div className="ml-auto h-12 w-2/5 rounded-2xl ns-skeleton" />
            <div className="h-28 w-4/5 rounded-2xl ns-skeleton" />
            <div className="ml-auto h-10 w-1/3 rounded-2xl ns-skeleton" />
          </div>
        ) : !visibleMessages.length && !waiting ? (
          <Welcome learner={summary?.learner} configured={configured} onPick={sendMessage} disabled={sending || configured === false} compact={isWidget} />
        ) : (
          <div className="mx-auto flex w-full max-w-3xl flex-col gap-5 py-2">
            {visibleMessages.map((message) => (
              <MessageBubble key={message.id} message={message} onRetry={retryMessage} onEdit={editMessage} disabled={sending} />
            ))}
            {waiting ? <ThinkingIndicator stage={stage} /> : null}
          </div>
        )}
      </div>

      <div className="relative">
        <AnimatePresence>
          {showJump ? (
            <motion.button
              type="button"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 8 }}
              onClick={() => { stickToBottom.current = true; scrollToBottom() }}
              className="copilot-jump"
              aria-label="Scroll to latest message"
            >
              <ArrowDown size={16} />
            </motion.button>
          ) : null}
        </AnimatePresence>
        <div className="copilot-chat__footer">
          <Composer ref={composerRef} value={input} onChange={setInput} onSend={sendMessage} busy={sending} disabled={configured === false} />
          <p className="mt-2 text-center text-[11px] text-[var(--text-muted)]">
            {isWidget
              ? 'Uses your NextStep AI profile and progress. It can make mistakes.'
              : 'The Copilot uses your NextStep AI profile and progress. It can make mistakes, so double-check important advice.'}
          </p>
        </div>
      </div>
    </section>
  )

  const dialogs = (
    <>
      <Drawer open={historyOpen} title="Conversations" subtitle="Your previous chats with the Copilot" onClose={() => setHistoryOpen(false)} width="max-w-sm">
        <button type="button" onClick={startNewConversation} disabled={sending} className="btn-primary mb-4 w-full !py-3">
          <Plus size={17} /> New conversation
        </button>
        {historyList}
      </Drawer>
      <ConfirmDialog request={confirmRequest} busy={deleting} onCancel={() => { if (!deleting) setConfirmRequest(null) }} onConfirm={confirmDelete} />
    </>
  )

  if (isWidget) {
    return (
      <>
        {chat}
        {dialogs}
      </>
    )
  }

  return (
    <div className="mx-auto w-full max-w-7xl px-3 py-4 sm:px-5 lg:py-6">
      <div className="copilot-layout">
        <aside className="copilot-sidebar hidden lg:flex" aria-label="Conversation history">
          <button type="button" onClick={startNewConversation} disabled={sending} className="btn-primary w-full !py-3">
            <Plus size={17} /> New conversation
          </button>
          <p className="mt-5 px-2 text-[0.68rem] font-extrabold uppercase tracking-[0.18em] text-[var(--text-muted)]">History</p>
          <div className="mt-2 min-h-0 flex-1 overflow-y-auto pr-1 copilot-scroll">{historyList}</div>
        </aside>
        {chat}
      </div>
      {dialogs}
    </div>
  )
}

export default CopilotChat
