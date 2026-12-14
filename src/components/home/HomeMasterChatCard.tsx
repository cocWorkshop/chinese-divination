'use client'

import { useState, useRef, useEffect, useCallback } from 'react'
import Link from 'next/link'
import { motion, useReducedMotion } from 'framer-motion'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import remarkCjkFriendly from '@/lib/remarkCjkFriendly'
import { MasterXuanIcon } from '@/components/DivinationIcons'
import { T, langKey } from '@/lib/i18n'
import { useMasterChat } from '@/components/master/MasterChatContext'
import ExpandedView from '@/components/master/widget/ExpandedView'
import MemoryGateModal from '@/components/master/widget/MemoryGateModal'
import type { GateIntent } from '@/components/master/widget/CollapsedBar'
import {
  GUEST_MAX_TURNS,
  GUEST_MAX_USER_CHARS,
  GUEST_STARTER_QUESTIONS,
  pickRandomStarterQuestions,
  type GuestStarterQuestion,
} from '@/lib/master/guestChatConfig'

interface HomeMasterChatCardProps {
  lang: string
  isAuthenticated: boolean
}

interface DialogMessage {
  id: string
  role: 'user' | 'assistant'
  content: string
}

export default function HomeMasterChatCard({
  lang,
  isAuthenticated,
}: HomeMasterChatCardProps) {
  const masterChat = useMasterChat()
  const [gateIntent, setGateIntent] = useState<GateIntent | null>(null)
  const needsMemoryGate = !masterChat.portraitEnabled || !masterChat.disclosureSeen
  const gateVisible = needsMemoryGate && gateIntent !== null

  const resolveGate = async (action: 'enable' | 'decline') => {
    const intent = gateIntent
    if (action === 'enable') {
      await masterChat.setPortraitEnabled(true)
      await masterChat.markDisclosureSeen()
      setGateIntent(null)
      if (intent?.kind === 'send') {
        masterChat.sendMessage(intent.message)
      }
    } else {
      await masterChat.setPortraitEnabled(false)
      await masterChat.markDisclosureSeen()
      setGateIntent(null)
    }
  }

  const prefersReducedMotion = useReducedMotion()
  const transcriptRef = useRef<HTMLDivElement>(null)
  const abortRef = useRef<AbortController | null>(null)
  const nextIdRef = useRef(1)

  const [starterQuestions, setStarterQuestions] = useState<GuestStarterQuestion[]>(() =>
    GUEST_STARTER_QUESTIONS.slice(0, 3),
  )
  const [messages, setMessages] = useState<DialogMessage[]>([])
  const [input, setInput] = useState('')
  const [streaming, setStreaming] = useState(false)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const [turnsUsed, setTurnsUsed] = useState(0)
  const [serverLimitHit, setServerLimitHit] = useState(false)

  const genId = () => `guest-msg-${nextIdRef.current++}`

  // Pick 3 random everyday starter questions on client mount (hydration-safe)
  useEffect(() => {
    setStarterQuestions(pickRandomStarterQuestions(3))
  }, [])

  // Clean up any in-flight SSE stream on unmount
  useEffect(() => {
    return () => {
      abortRef.current?.abort()
    }
  }, [])

  // Auto-scroll strictly inside the transcript box (never hijacks page scroll)
  const scrollTranscriptToBottom = useCallback(() => {
    const el = transcriptRef.current
    if (!el) return
    el.scrollTop = el.scrollHeight
  }, [])

  useEffect(() => {
    scrollTranscriptToBottom()
  }, [messages, streaming, scrollTranscriptToBottom])

  const greetingText = T(
    lang,
    '朋友你好，最近有什麼想算一算，或心裡拿不定主意的事嗎？',
    "Hi friend, anything on your mind lately you'd like to look into?",
  )

  const limitReached = serverLimitHit || (turnsUsed >= GUEST_MAX_TURNS && !streaming)

  const sendMessage = useCallback(
    async (rawText: string) => {
      const text = rawText.trim()
      if (!text || streaming || turnsUsed >= GUEST_MAX_TURNS || serverLimitHit) return

      setErrorMsg(null)
      setInput('')

      const userMsg: DialogMessage = { id: genId(), role: 'user', content: text }
      const assistantPlaceholderId = genId()

      // Build stateless API payload from proactive greeting + conversation so far + new user turn
      const apiHistory = [
        { role: 'assistant' as const, content: greetingText },
        ...messages.map((m) => ({ role: m.role, content: m.content })),
        { role: 'user' as const, content: text },
      ]

      const nextTurnCount = turnsUsed + 1
      setTurnsUsed(nextTurnCount)
      setMessages((prev) => [
        ...prev,
        userMsg,
        { id: assistantPlaceholderId, role: 'assistant', content: '' },
      ])
      setStreaming(true)

      const controller = new AbortController()
      abortRef.current = controller
      let activeBubbleId = assistantPlaceholderId

      try {
        const res = await fetch('/api/master/guest', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            messages: apiHistory,
            lang: langKey(lang),
            tzOffsetMin: new Date().getTimezoneOffset(),
          }),
          signal: controller.signal,
        })

        if (!res.ok) {
          const data = await res.json().catch(() => null)
          if (data?.code === 'GUEST_TURN_LIMIT_REACHED') {
            setServerLimitHit(true)
            setTurnsUsed(GUEST_MAX_TURNS)
            setMessages((prev) => prev.filter((m) => m.id !== assistantPlaceholderId))
            return
          }
          if (data?.code === 'RATE_LIMITED') {
            throw new Error(
              T(lang, '提問過於頻繁，請稍候片刻再試。', 'Too many messages right now. Please pause a moment.'),
            )
          }
          throw new Error(
            T(lang, '玄機大師暫時未能回應，請稍後再試。', 'Master Xuanji is momentarily unavailable. Please try again.'),
          )
        }

        if (!res.body) {
          throw new Error(T(lang, '連線中斷，請稍後重試。', 'Connection interrupted. Please retry.'))
        }

        const reader = res.body.getReader()
        const decoder = new TextDecoder()
        let buffer = ''

        while (true) {
          const { done, value } = await reader.read()
          if (done) break
          buffer += decoder.decode(value, { stream: true })
          const lines = buffer.split('\n')
          buffer = lines.pop() ?? ''

          for (const line of lines) {
            const trimmedLine = line.trim()
            if (!trimmedLine.startsWith('data:')) continue
            const payload = trimmedLine.slice(5).trim()
            if (!payload) continue

            let evt: {
              type?: string
              content?: string
              message?: string
              turnsUsed?: number
            }
            try {
              evt = JSON.parse(payload)
            } catch {
              continue
            }

            if (evt.type === 'content' && evt.content) {
              const delta = evt.content
              const targetId = activeBubbleId
              setMessages((prev) =>
                prev.map((m) => (m.id === targetId ? { ...m, content: m.content + delta } : m)),
              )
            } else if (evt.type === 'bubble_break') {
              const nextBubbleId = genId()
              activeBubbleId = nextBubbleId
              setMessages((prev) => [
                ...prev,
                { id: nextBubbleId, role: 'assistant', content: '' },
              ])
            } else if (evt.type === 'done') {
              if (typeof evt.turnsUsed === 'number') {
                setTurnsUsed(evt.turnsUsed)
              }
            } else if (evt.type === 'error') {
              setErrorMsg(
                evt.message ||
                  T(lang, '玄機大師暫時未能回應，請稍後再試。', 'Master Xuanji is momentarily unavailable.'),
              )
            }
          }
        }
      } catch (err) {
        if (controller.signal.aborted) {
          setMessages((prev) => prev.filter((m) => !(m.id === activeBubbleId && !m.content.trim())))
          return
        }
        setTurnsUsed((prev) => Math.max(0, prev - 1))
        setMessages((prev) => prev.filter((m) => m.id !== assistantPlaceholderId))
        setErrorMsg(
          err instanceof Error
            ? err.message
            : T(lang, '玄機大師暫時未能回應，請稍後再試。', 'Master Xuanji is momentarily unavailable.'),
        )
      } finally {
        setStreaming(false)
        abortRef.current = null
        setMessages((prev) => prev.filter((m) => m.role === 'user' || m.content.trim().length > 0))
      }
    },
    [greetingText, lang, messages, serverLimitHit, streaming, turnsUsed],
  )

  const handleStop = () => {
    abortRef.current?.abort()
  }

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault()
      void sendMessage(input)
    }
  }

  if (isAuthenticated && masterChat.enabled) {
    return (
      <>
        <ExpandedView
          mode="inline"
          needsMemoryGate={needsMemoryGate}
          gateVisible={gateVisible}
          onRequestGate={setGateIntent}
        />
        <MemoryGateModal
          visible={gateVisible}
          isEn={lang === 'en'}
          onResolve={(action) => { void resolveGate(action) }}
        />
      </>
    )
  }

  return (
    <div className="oriental-sanctuary-card relative overflow-hidden flex flex-col">
      {/* Header — mirrors the authenticated Master dialog header */}
      <div className="flex items-center justify-between px-5 sm:px-6 py-4 gap-2 border-b border-gold/15">
        <div className="flex items-center gap-2.5 min-w-0">
          <MasterXuanIcon size={22} className="shrink-0" />
          <h2
            className="font-serif text-base sm:text-lg tracking-wide whitespace-nowrap"
            style={{ color: 'var(--gold)' }}
          >
            {T(lang, '玄機大師', 'Master Xuanji')}
          </h2>
          {streaming && (
            <span className="w-1.5 h-1.5 rounded-full bg-[var(--gold)] animate-pulse shrink-0" />
          )}
        </div>
      </div>

      {/* Scrollable Transcript Area */}
      <div
        ref={transcriptRef}
        className="h-[min(340px,calc(100vh-23rem))] sm:h-[min(410px,calc(100vh-22rem))] min-h-[240px] overflow-y-auto custom-scrollbar px-5 sm:px-6 py-5 space-y-3.5"
      >
        {/* Proactive Greeting Bubble */}
        <motion.div
          initial={prefersReducedMotion ? false : { opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
          className="flex items-center justify-start w-full"
        >
          <div
            className="max-w-[85%] sm:max-w-[75%] rounded-2xl px-4 py-3 text-sm leading-relaxed font-serif"
            style={{
              background: 'var(--card-bg)',
              border: '1px solid var(--card-border)',
              color: 'var(--text-primary)',
            }}
          >
            {greetingText}
          </div>
        </motion.div>

        {/* Three randomly chosen everyday starter questions */}
        {turnsUsed === 0 && (
          <motion.div
            initial={prefersReducedMotion ? false : { opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, delay: 0.08 }}
            className="flex flex-col items-start gap-2 pt-0.5"
          >
            {starterQuestions.map((item) => {
              const label = T(lang, item.zh, item.en)
              return (
                <button
                  key={item.zh}
                  type="button"
                  disabled={streaming}
                  onClick={() => void sendMessage(label)}
                  className="text-left px-3.5 py-2 rounded-xl text-xs sm:text-[13px] font-serif transition-all flex items-center gap-2 cursor-pointer group hover:border-[var(--gold)] hover:text-[var(--gold)] focus:outline-none focus-visible:ring-2 focus-visible:ring-gold/70"
                  style={{
                    background: 'var(--card-bg)',
                    border: '1px solid var(--card-border)',
                    color: 'var(--text-secondary)',
                  }}
                >
                  <span className="leading-snug">{label}</span>
                  <span className="text-gold/50 group-hover:text-gold group-hover:translate-x-0.5 transition-all shrink-0">
                    →
                  </span>
                </button>
              )
            })}
          </motion.div>
        )}

        {/* Live Conversation Messages */}
        {messages.map((msg, idx) => {
          const isUser = msg.role === 'user'
          const isLastMessage = idx === messages.length - 1
          const isWaitingForFirstToken = !isUser && isLastMessage && streaming && !msg.content

          return (
            <motion.div
              key={msg.id}
              initial={prefersReducedMotion ? false : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.25 }}
              className={`flex items-center w-full ${isUser ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className="max-w-[85%] sm:max-w-[75%] rounded-2xl px-4 py-3 break-words"
                style={{
                  background: isUser ? 'var(--accent-bg)' : 'var(--card-bg)',
                  border: `1px solid ${isUser ? 'var(--border-gold)' : 'var(--card-border)'}`,
                }}
              >
                {isUser ? (
                  <p
                    className="text-sm leading-relaxed whitespace-pre-line"
                    style={{ color: 'var(--text-primary)' }}
                  >
                    {msg.content}
                  </p>
                ) : isWaitingForFirstToken ? (
                  <span
                    className="inline-flex gap-1 py-0.5"
                    role="status"
                    aria-label={T(lang, '大師正在輸入', 'Master is typing')}
                  >
                    <span className="w-1.5 h-1.5 rounded-full bg-[var(--gold)] animate-pulse" />
                    <span className="w-1.5 h-1.5 rounded-full bg-[var(--gold)] animate-pulse [animation-delay:200ms]" />
                    <span className="w-1.5 h-1.5 rounded-full bg-[var(--gold)] animate-pulse [animation-delay:400ms]" />
                  </span>
                ) : (
                  <div
                    className="text-sm leading-relaxed font-serif prose-master"
                    style={{ color: 'var(--text-primary)' }}
                  >
                    <ReactMarkdown remarkPlugins={[remarkGfm, remarkCjkFriendly]}>
                      {msg.content}
                    </ReactMarkdown>
                  </div>
                )}
              </div>
            </motion.div>
          )
        })}

        {errorMsg && (
          <div className="px-3.5 py-2 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-600 dark:text-rose-400 font-serif">
            {errorMsg}
          </div>
        )}
      </div>

      {/* Input Area OR Sign-in Gate */}
      <div className="px-5 sm:px-6 py-4 border-t border-gold/15">
        {limitReached ? (
          <div className="rounded-xl p-3.5 bg-gold/[0.08] border border-gold/30 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
            <p className="text-sm font-serif text-[var(--text-primary)]">
              {isAuthenticated
                ? T(lang, '前往占卜室繼續與大師對話', 'Continue chatting in the Workspace')
                : T(lang, '註冊或登入帳號，即可繼續與玄機大師對話', 'Sign up or log in to continue chatting with Master Xuanji')}
            </p>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {isAuthenticated ? (
                <Link
                  href="/divination"
                  className="px-4 py-2 rounded-xl text-xs font-serif font-semibold bg-gradient-to-r from-[#e5bf69] via-[#f0d38c] to-[#d4a853] dark:from-[#d4a853] dark:via-[#e5be6a] dark:to-[#c99738] text-[#241807] border border-[#c89b3c]/50 dark:border-[#f3d794]/50 hover:brightness-105 transition-all shadow-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-gold/80"
                >
                  {T(lang, '進入占卜室', 'Open Workspace')}
                </Link>
              ) : (
                <>
                  <Link
                    href="/register"
                    className="px-4 py-2 rounded-xl text-xs font-serif font-semibold bg-gradient-to-r from-[#e5bf69] via-[#f0d38c] to-[#d4a853] dark:from-[#d4a853] dark:via-[#e5be6a] dark:to-[#c99738] text-[#241807] border border-[#c89b3c]/50 dark:border-[#f3d794]/50 hover:brightness-105 transition-all shadow-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-gold/80"
                  >
                    {T(lang, '註冊', 'Sign Up')}
                  </Link>
                  <Link
                    href="/login"
                    className="px-4 py-2 rounded-xl text-xs font-serif border border-gold/35 bg-gold/10 hover:bg-gold/20 text-gold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-gold/70"
                  >
                    {T(lang, '登入', 'Log In')}
                  </Link>
                </>
              )}
            </div>
          </div>
        ) : (
          <form
            onSubmit={(e) => {
              e.preventDefault()
              void sendMessage(input)
            }}
            className="flex items-end gap-2"
          >
            <textarea
              rows={1}
              value={input}
              maxLength={GUEST_MAX_USER_CHARS}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              disabled={streaming}
              placeholder={T(lang, '請問大師...', 'Ask the Master...')}
              className="flex-1 resize-none rounded-xl px-4 py-2.5 text-sm sm:text-base focus:outline-none focus:ring-1 focus:ring-gold/40 transition-all disabled:opacity-60 font-serif"
              style={{
                color: 'var(--text-primary)',
                backgroundColor: 'var(--card-bg)',
                border: '1px solid var(--card-border)',
                maxHeight: '120px',
              }}
            />
            {streaming ? (
              <button
                type="button"
                onClick={handleStop}
                className="rounded-xl px-4 py-2.5 text-sm font-serif border border-gold/35 bg-gold/10 hover:bg-gold/20 text-gold transition-colors cursor-pointer shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-gold/70"
              >
                {T(lang, '停止', 'Stop')}
              </button>
            ) : (
              <button
                type="submit"
                disabled={!input.trim()}
                className="rounded-xl px-4 py-2.5 text-sm font-serif font-semibold bg-gradient-to-r from-[#e5bf69] via-[#f0d38c] to-[#d4a853] dark:from-[#d4a853] dark:via-[#e5be6a] dark:to-[#c99738] text-[#241807] border border-[#c89b3c]/50 dark:border-[#f3d794]/50 hover:brightness-105 transition-all cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-gold/80"
              >
                {T(lang, '發送', 'Send')}
              </button>
            )}
          </form>
        )}
      </div>
    </div>
  )
}
