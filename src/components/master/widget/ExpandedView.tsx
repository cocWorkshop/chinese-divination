'use client'

/**
 * Expanded shape — fullscreen overlay (z-50) with header, transcript, and
 * input row. Owns its own input state, scroll refs, and the new-chat
 * confirm modal. The widget-level memory gate modal renders ABOVE this
 * view and is signaled via `onRequestGate`.
 *
 * Auto-scroll behavior: snaps instantly to the bottom on first paint after
 * open (so the user lands at the latest turn), then smooth-scrolls for
 * subsequent message arrivals — unless the user has scrolled up.
 */

import { useEffect, useMemo, useRef, useState, KeyboardEvent } from 'react'
import { useRouter, usePathname } from 'next/navigation'
import { motion, AnimatePresence } from 'framer-motion'
import toast from 'react-hot-toast'
import { useMasterChat, type MasterMsg } from '../MasterChatContext'
import { useLang } from '@/components/LanguageContext'
import { renderGreeting } from '@/lib/master/greetings'
import { withCtaNonce } from '@/lib/master/ctaNav'
import MessageBubble from './MessageBubble'
import type { GateIntent } from './CollapsedBar'
import { PlusIcon, CloseIcon, CopyIcon } from '@/components/DivinationIcons'
import { copyToClipboard, formatMessagesForCopy } from './chatCopy'
import { MasterWelcomeBoard } from './MasterWelcomeBoard'
import { T } from '@/lib/i18n'
import { langKey } from '@/lib/i18n'

interface Props {
  needsMemoryGate: boolean
  gateVisible: boolean
  onRequestGate: (intent: GateIntent) => void
  /** 'overlay' (default floating modal/dock) vs 'inline' (embedded directly in homepage section 3). */
  mode?: 'overlay' | 'inline'
}

interface OracleDetail {
  twName: string
  enName: string
  icon: string
  guidanceChips: { tw: string; en: string }[]
}

const ORACLE_DETAILS: Record<string, OracleDetail> = {
  bazi: {
    twName: '八字命理',
    enName: 'BaZi Chart',
    icon: '📜',
    guidanceChips: [
      { tw: '不知出生時辰如何定盤？', en: 'How to cast if exact birth hour is unknown?' },
      { tw: '早子時與夜子時如何劃分？', en: 'How to divide early vs late Zi hour?' },
      { tw: '真太陽時經度校正要訣', en: 'Solar time & longitude correction tips' },
    ],
  },
  ziwei: {
    twName: '紫微斗數',
    enName: 'ZiWei DouShu',
    icon: '✨',
    guidanceChips: [
      { tw: '閏月出生在紫微中如何排盤？', en: 'How is leap month calculated in ZiWei?' },
      { tw: '時辰交界（如11:00）如何定時？', en: 'How to resolve boundary hour casting?' },
      { tw: '出生地經緯度對命盤有何影響？', en: 'Impact of birth coordinates on chart?' },
    ],
  },
  liuyao: {
    twName: '六爻神卦',
    enName: 'LiuYao Divination',
    icon: '🪙',
    guidanceChips: [
      { tw: '起卦搖銅錢時如何集中意念？', en: 'How to focus intent when tossing coins?' },
      { tw: '同一個問題可以多次重占嗎？', en: 'Can I recast for the exact same concern?' },
      { tw: '六爻動爻過多時如何取用？', en: 'How to interpret multiple changing lines?' },
    ],
  },
  iching: {
    twName: '易經周易',
    enName: 'I Ching Hexagram',
    icon: '☯',
    guidanceChips: [
      { tw: '心念如何收束以契合易理？', en: 'How to focus mind to align with the I Ching?' },
      { tw: '本卦與變卦的核心關係是什麼？', en: 'Base vs changed hexagram relationship?' },
      { tw: '何時宜動？何時宜靜？', en: 'When to act vs when to hold still?' },
    ],
  },
  tarot: {
    twName: '塔羅牌陣',
    enName: 'Tarot Spread',
    icon: '🃏',
    guidanceChips: [
      { tw: '抽牌時如何收束雜念？', en: 'How to quiet the mind during card draw?' },
      { tw: '逆位牌象徵阻滯還是轉機？', en: 'Do reversed cards mean blocks or turning points?' },
      { tw: '如何向牌面提出更精準的問句？', en: 'How to formulate clearer card questions?' },
    ],
  },
  meihua: {
    twName: '梅花易數',
    enName: 'Plum Blossom',
    icon: '🌸',
    guidanceChips: [
      { tw: '先天起卦與後天起卦如何抉擇？', en: 'Choosing between pre-heaven & post-heaven?' },
      { tw: '起卦時如何捕捉眼前外應靈兆？', en: 'How to perceive spontaneous outer omens?' },
    ],
  },
  qimen: {
    twName: '奇門遁甲',
    enName: 'QiMen DunJia',
    icon: '🧭',
    guidanceChips: [
      { tw: '奇門問事如何以事定宮？', en: 'How to designate focal palace by inquiry?' },
      { tw: '當前時辰局數的感應玄機？', en: 'Resonance of current hour cosmic bureau?' },
    ],
  },
  fengshui: {
    twName: '風水堪輿',
    enName: 'FengShui Audit',
    icon: '🏔️',
    guidanceChips: [
      { tw: '如何準確測定住宅大門坐向？', en: 'How to accurately measure entrance facing?' },
      { tw: '住宅缺角對不同家庭成員的影響？', en: 'Impact of missing corners on members?' },
    ],
  },
  xiaoliuren: {
    twName: '小六壬',
    enName: 'Xiao Liu Ren',
    icon: '✋',
    guidanceChips: [
      { tw: '小六壬掐指推算之法？', en: 'Rules for Xiao Liu Ren finger counting?' },
      { tw: '急事突發如何立斷吉凶？', en: 'How to judge sudden urgent matters?' },
    ],
  },
}

export default function ExpandedView({ needsMemoryGate, gateVisible, onRequestGate, mode = 'overlay' }: Props) {
  const isInline = mode === 'inline'
  const { lang } = useLang()
  const isEn = lang === 'en'
  const {
    setShape,
    messages,
    loading,
    toolStatus,
    greetingHints,
    sendMessage,
    startNewSession,
    widgetOpener,
    notifyTyping,
    interruptCooldownUntil,
    portraitEnabled,
    setPortraitEnabled,
    viewingReadingId,
    viewingReadingQuestions,
  } = useMasterChat()

  const isReadingMode = Boolean(viewingReadingId || (viewingReadingQuestions && viewingReadingQuestions.length > 0))

  const [input, setInput] = useState('')
  const [showMemoryPanel, setShowMemoryPanel] = useState(false)
  const [showDeleteMemoryConfirm, setShowDeleteMemoryConfirm] = useState(false)
  const [deleteMemoryLoading, setDeleteMemoryLoading] = useState(false)
  const [isSelectMode, setIsSelectMode] = useState(false)
  const [selectedIndices, setSelectedIndices] = useState<Set<number>>(new Set())
  const scrollRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLTextAreaElement>(null)
  const memoryPopoverRef = useRef<HTMLDivElement>(null)
  const memoryTriggerRef = useRef<HTMLButtonElement>(null)
  const userScrolledRef = useRef(false)
  // True for the first scroll-effect fire after the view mounts. Lets us
  // snap instantly to the bottom on open instead of smooth-scrolling from
  // top → bottom (which exposes the entire history in fast-forward).
  const justOpenedRef = useRef(true)
  const router = useRouter()
  const pathname = usePathname()
  const isWorkspace = pathname?.startsWith('/divination') || pathname?.startsWith('/reading')
  const oracleMatch = pathname?.match(/^\/divination\/([a-z0-9_-]+)$/)
  const currentOracleType = oracleMatch && oracleMatch[1] !== 'undefined' ? oracleMatch[1] : null
  const activeOracleMeta: OracleDetail | null = currentOracleType
    ? ORACLE_DETAILS[currentOracleType] || {
        twName: '正統術數',
        enName: 'Divination',
        icon: '📜',
        guidanceChips: [
          { tw: '本次起盤需注意什麼心念？', en: 'What mindset should I hold for this reading?' },
          { tw: '起盤完成後大師會如何解讀？', en: 'How will the Master analyze my result?' },
        ],
      }
    : null

  // Templated greeting (NOT LLM-generated) — rendered when the message list
  // is empty.
  const greeting = useMemo(
    () =>
      renderGreeting({
        lang: langKey(lang),
        hasReadings: greetingHints.hasReadings,
        lastReading: greetingHints.lastReading,
        readingTypeCounts: greetingHints.readingTypeCounts,
        temporalContext: greetingHints.temporalContext,
        temporalInsight: greetingHints.temporalInsight,
        userProfileSummary: greetingHints.userProfileSummary,
        // Reuse the opener picked once at provider mount — the user
        // already saw this exact line in the collapsed bar's hint, so
        // randomizing again here would produce two introductions.
        presetOpener: widgetOpener,
      }),
    [
      lang,
      greetingHints.hasReadings,
      greetingHints.lastReading,
      greetingHints.readingTypeCounts,
      greetingHints.temporalContext,
      greetingHints.temporalInsight,
      greetingHints.userProfileSummary,
      widgetOpener,
    ],
  )

  // Auto-scroll on new messages. Instant on first paint, smooth thereafter.
  useEffect(() => {
    const el = scrollRef.current
    if (!el || userScrolledRef.current || isSelectMode) return
    const behavior: ScrollBehavior = justOpenedRef.current ? 'auto' : 'smooth'
    requestAnimationFrame(() => {
      el.scrollTo({ top: el.scrollHeight, behavior })
    })
    if (justOpenedRef.current) justOpenedRef.current = false
  }, [messages, toolStatus, isSelectMode])

  // Focus input on mount in overlay mode only — never steal focus or jump scroll on inline homepage.
  useEffect(() => {
    if (isInline) return
    setTimeout(() => inputRef.current?.focus(), 100)
  }, [isInline])

  // Dismiss memory popover on any click/tap outside the popover & its trigger
  // (covers the left split-screen workspace, navbar, header, and chat body).
  useEffect(() => {
    if (!showMemoryPanel) return
    const onPointerDownOutside = (e: PointerEvent) => {
      const target = e.target as Node | null
      if (!target) return
      if (memoryPopoverRef.current?.contains(target)) return
      if (memoryTriggerRef.current?.contains(target)) return
      setShowMemoryPanel(false)
      setShowDeleteMemoryConfirm(false)
    }
    document.addEventListener('pointerdown', onPointerDownOutside, true)
    return () => document.removeEventListener('pointerdown', onPointerDownOutside, true)
  }, [showMemoryPanel])

  // Escape closes the memory popover first, then exits selection mode, or collapses the overlay.
  useEffect(() => {
    const onKeyDown = (e: globalThis.KeyboardEvent) => {
      if (e.key === 'Escape' && !gateVisible) {
        if (showMemoryPanel) {
          setShowMemoryPanel(false)
          setShowDeleteMemoryConfirm(false)
        } else if (isSelectMode) {
          setIsSelectMode(false)
          setSelectedIndices(new Set())
        } else if (!isInline) {
          setShape('collapsed')
        }
      }
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [gateVisible, isInline, isSelectMode, showMemoryPanel, setShape])

  const handleDeleteMemory = async () => {
    if (deleteMemoryLoading) return
    setDeleteMemoryLoading(true)
    try {
      const res = await fetch('/api/profile/portrait', { method: 'DELETE' })
      if (res.ok) {
        toast.success(T(lang, '大師記憶已清除', 'Master memory cleared'))
        setShowDeleteMemoryConfirm(false)
        setShowMemoryPanel(false)
      } else {
        toast.error(T(lang, '清除失敗，請稍後重試', 'Failed to clear memory, please retry'))
      }
    } catch {
      toast.error(T(lang, '操作失敗，請稍後重試', 'Operation failed, please retry'))
    } finally {
      setDeleteMemoryLoading(false)
    }
  }

  const selectableIndices = useMemo(() => {
    return messages
      .map((m, idx) => ({ m, idx }))
      .filter(({ m }) => m.kind !== 'feedback_prompt' && (m.content || m.readingCardPayload || m.ctaPayload))
      .map(({ idx }) => idx)
  }, [messages])

  const allSelected = selectableIndices.length > 0 && selectableIndices.every((i) => selectedIndices.has(i))

  const handleToggleSelectAll = () => {
    if (allSelected) {
      setSelectedIndices(new Set())
    } else {
      setSelectedIndices(new Set(selectableIndices))
    }
  }

  const handleCopySelected = async () => {
    if (selectedIndices.size === 0) return
    const sortedIndices = Array.from(selectedIndices).sort((a, b) => a - b)
    const selectedMsgs = sortedIndices.map((i) => messages[i]).filter(Boolean)
    const formatted = formatMessagesForCopy(selectedMsgs, isEn)
    if (!formatted) {
      toast.error(T(lang, '無有效文字可複製', 'No copyable text'))
      return
    }
    const ok = await copyToClipboard(formatted)
    if (ok) {
      toast.success(
        T(
          lang,
          `已複製 ${selectedIndices.size} 條聊天記錄！`,
          `Copied ${selectedIndices.size} chat messages!`
        )
      )
      setIsSelectMode(false)
      setSelectedIndices(new Set())
    } else {
      toast.error(T(lang, '複製失敗，請重試', 'Copy failed, please retry'))
    }
  }

  const handleSend = (text?: string) => {
    const msg = (text ?? input).trim()
    if (!msg || loading) return
    if (needsMemoryGate) {
      onRequestGate({ kind: 'send', message: msg })
      return
    }
    setInput('')
    notifyTyping(0)  // draft consumed — clear the typing guard
    userScrolledRef.current = false
    sendMessage(msg)
    inputRef.current?.focus()
  }

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSend()
    }
  }

  // Live countdown for the interrupt rate-limit cooldown. The provider drops
  // over-cap interrupts after they were already rendered as bubbles, so a
  // persistent notice (not just the one-shot toast) is the only honest signal
  // that the last message never reached the master.
  const [cooldownLeft, setCooldownLeft] = useState(0)
  useEffect(() => {
    if (!interruptCooldownUntil) {
      setCooldownLeft(0)
      return
    }
    const tick = () =>
      setCooldownLeft(Math.max(0, Math.ceil((interruptCooldownUntil - Date.now()) / 1000)))
    tick()
    const id = setInterval(tick, 1000)
    return () => clearInterval(id)
  }, [interruptCooldownUntil])

  const handleScroll = () => {
    const el = scrollRef.current
    if (!el) return
    const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight
    userScrolledRef.current = distanceFromBottom > 80
  }

  const handleCtaClick = (msg: MasterMsg) => {
    if (!msg.ctaPayload) return
    const isDesktop = typeof window !== 'undefined' && window.innerWidth >= 1024
    if (!isDesktop) {
      setShape('collapsed')
    }
    router.push(withCtaNonce(msg.ctaPayload.url))
  }

  const handleReadingCardClick = (url: string) => {
    const isDesktop = typeof window !== 'undefined' && window.innerWidth >= 1024
    if (!isDesktop) {
      setShape('collapsed')
    }
    router.push(url)
  }

  const showWelcome = messages.length === 0

  return (
    <AnimatePresence>
      <motion.div
        key={isInline ? 'inline-master' : 'expanded'}
        initial={isInline ? false : { opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={isInline ? undefined : { opacity: 0 }}
        transition={{ duration: 0.2 }}
        className={
          isInline
            ? 'relative w-full'
            : `fixed inset-0 z-50 flex items-center justify-center p-0 sm:p-4 ${
                isWorkspace
                  ? 'lg:inset-auto lg:top-16 lg:bottom-0 lg:right-0 lg:left-auto lg:w-[440px] xl:w-[480px] 2xl:w-[520px] lg:z-30 lg:p-0 lg:block'
                  : ''
              }`
        }
        style={{ paddingTop: isInline || isWorkspace ? undefined : 'env(safe-area-inset-top)' }}
      >
        {!isInline && (
          <div
            className={`absolute inset-0 ${isWorkspace ? 'lg:hidden' : ''}`}
            style={{ background: 'radial-gradient(ellipse at 50% 0%, rgba(212,175,55,0.06) 0%, var(--bg-primary) 70%)' }}
          />
        )}

        <motion.div
          initial={isInline ? false : { y: 40, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={isInline ? undefined : { y: 40, opacity: 0 }}
          transition={{ type: 'spring', stiffness: 220, damping: 24 }}
          className={
            isInline
              ? 'oriental-sanctuary-card relative w-full h-[min(520px,calc(100vh-14rem))] sm:h-[min(600px,calc(100vh-13rem))] min-h-[360px] flex flex-col overflow-hidden'
              : `relative w-full max-w-[100vw] h-full sm:h-[85vh] sm:max-w-2xl flex flex-col rounded-none sm:rounded-2xl overflow-hidden shadow-2xl ${
                  isWorkspace
                    ? 'border border-[var(--card-border)] lg:w-full lg:max-w-none lg:h-full lg:rounded-none lg:border-l lg:border-t-0 lg:border-r-0 lg:border-b-0 lg:border-[rgba(212,168,83,0.25)] lg:shadow-2xl'
                    : 'border border-[var(--card-border)]'
                }`
          }
          role={isInline || isWorkspace ? 'region' : 'dialog'}
          aria-modal={isInline || isWorkspace ? undefined : true}
          aria-label={T(lang, '玄機對話', 'XuanJi chat')}
        >
          {!isInline && (
            <div className="absolute inset-0" style={{ backgroundColor: 'var(--bg-primary)', opacity: 0.98 }} />
          )}

          {/* Header */}
          <div
            className="relative z-20 flex items-center justify-between px-3.5 sm:px-5 py-3 sm:py-3.5 gap-1.5 sm:gap-2.5 min-w-0"
            style={{ borderBottom: '1px solid var(--card-border)' }}
          >
            <div className="flex items-center gap-1.5 sm:gap-2.5 min-w-0 shrink">
              <h2 className="xj-master-emblem font-serif font-medium text-lg tracking-[0.14em] leading-none select-none whitespace-nowrap shrink-0">
                {T(lang, '玄機', 'XuanJi')}
              </h2>
              <button
                ref={memoryTriggerRef}
                type="button"
                onClick={() => {
                  setShowMemoryPanel((prev) => {
                    const next = !prev
                    if (!next) setShowDeleteMemoryConfirm(false)
                    return next
                  })
                }}
                className={`w-6 h-6 rounded-full transition-colors flex items-center justify-center shrink-0 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-gold/70 ${
                  showMemoryPanel
                    ? 'bg-gold/15 ring-1 ring-gold/30'
                    : 'hover:bg-gold/10'
                }`}
                title={
                  loading
                    ? T(lang, '玄機推演中 · 點擊調整記憶設定', 'XuanJi responding · Click for memory settings')
                    : T(lang, '大師記憶設定', 'Master memory settings')
                }
                aria-label={T(lang, '大師記憶設定', 'Master memory settings')}
                aria-expanded={showMemoryPanel}
                aria-haspopup="dialog"
              >
                <span
                  className={`w-2 h-2 rounded-full shrink-0 transition-colors ${
                    loading
                      ? 'bg-[var(--gold)] animate-pulse shadow-[0_0_8px_rgba(224,184,101,0.65)]'
                      : portraitEnabled
                        ? 'bg-emerald-400 shadow-[0_0_6px_rgba(52,211,153,0.55)]'
                        : 'bg-rose-400'
                  }`}
                />
              </button>
            </div>
            <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
              {messages.length > 0 && (
                <button
                  onClick={() => {
                    setShowMemoryPanel(false)
                    setShowDeleteMemoryConfirm(false)
                    if (isSelectMode) {
                      if (selectedIndices.size > 0) {
                        void handleCopySelected()
                      } else {
                        setIsSelectMode(false)
                        setSelectedIndices(new Set())
                      }
                    } else {
                      setIsSelectMode(true)
                      setSelectedIndices(new Set())
                    }
                  }}
                  className={`flex items-center gap-1 sm:gap-1.5 px-2 sm:px-2.5 h-7 sm:h-8 rounded-full text-xs transition-colors whitespace-nowrap shrink-0 ${
                    isSelectMode && selectedIndices.size > 0
                      ? 'bg-[var(--gold)] text-[#080c17] font-medium shadow-sm hover:brightness-110 active:scale-[0.98]'
                      : isSelectMode
                        ? 'bg-[rgba(212,175,55,0.2)] text-[var(--gold)] border-[var(--gold)] font-medium shadow-sm'
                        : 'hover:bg-[rgba(212,175,55,0.08)] text-[var(--text-muted)]'
                  }`}
                  style={{ border: isSelectMode && selectedIndices.size > 0 ? 'none' : '1px solid var(--card-border)' }}
                  title={
                    isSelectMode
                      ? selectedIndices.size > 0
                        ? T(lang, '完成', 'Done')
                        : T(lang, '退出選擇模式', 'Exit selection mode')
                      : T(lang, '多選複製聊天記錄', 'Select & copy messages')
                  }
                  aria-label={
                    isSelectMode
                      ? selectedIndices.size > 0
                        ? T(lang, '完成', 'Done')
                        : T(lang, '退出選擇模式', 'Exit selection mode')
                      : T(lang, '多選複製聊天記錄', 'Select & copy messages')
                  }
                >
                  <CopyIcon size={13} color={isSelectMode && selectedIndices.size > 0 ? '#080c17' : 'var(--gold)'} />
                  {!isSelectMode ? (
                    <span className="hidden sm:inline">
                      {T(lang, '選擇複製', 'Select')}
                    </span>
                  ) : (
                    <span>
                      {selectedIndices.size > 0
                        ? T(lang, `完成 (${selectedIndices.size})`, `Done (${selectedIndices.size})`)
                        : T(lang, '完成', 'Done')}
                    </span>
                  )}
                </button>
              )}
              <button
                onClick={() => {
                  setShowMemoryPanel(false)
                  setShowDeleteMemoryConfirm(false)
                  setIsSelectMode(false)
                  setSelectedIndices(new Set())
                  void startNewSession()
                }}
                className="flex items-center gap-1 sm:gap-1.5 px-2 sm:px-3 h-7 sm:h-8 rounded-full text-xs transition-colors hover:bg-[rgba(212,175,55,0.08)] whitespace-nowrap shrink-0"
                style={{ color: 'var(--text-muted)', border: '1px solid var(--card-border)' }}
                title={T(lang, '開始新對話', 'Start a new chat')}
                aria-label={T(lang, '開始新對話', 'Start a new chat')}
              >
                <PlusIcon size={13} color="var(--gold)" />
                <span className="hidden sm:inline">{T(lang, '新對話', 'New chat')}</span>
              </button>
              {!isInline && (
                <button
                  onClick={() => {
                    setShowMemoryPanel(false)
                    setShowDeleteMemoryConfirm(false)
                    setShape('collapsed')
                  }}
                  className="w-7 h-7 sm:w-8 sm:h-8 flex items-center justify-center rounded-full transition-colors shrink-0 hover:bg-[rgba(212,175,55,0.08)]"
                  style={{ color: 'var(--text-muted)' }}
                  title={isWorkspace ? T(lang, '收起大師面板', 'Collapse Master panel') : T(lang, '收合對話', 'Close chat')}
                  aria-label={isWorkspace ? T(lang, '收起大師面板', 'Collapse Master panel') : T(lang, '收合對話', 'Close chat')}
                >
                  <CloseIcon size={15} />
                </button>
              )}
            </div>
          </div>

          <div className="relative flex-1 flex flex-col min-h-0">
            {/* Plan 1: Lightweight Frosted Popover anchored directly beneath the memory status dot */}
            <AnimatePresence>
              {showMemoryPanel && (
                <>
                  <motion.div
                    key="memory-popover-backdrop"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.16 }}
                    onClick={() => {
                      setShowMemoryPanel(false)
                      setShowDeleteMemoryConfirm(false)
                    }}
                    className="absolute inset-0 z-20 bg-black/20 dark:bg-black/35 backdrop-blur-[1px]"
                    aria-hidden="true"
                  />
                  <motion.div
                    ref={memoryPopoverRef}
                    key="memory-popover-card"
                    role="dialog"
                    aria-label={T(lang, '大師記憶設定', 'Master Memory Settings')}
                    initial={{ opacity: 0, y: -6, scale: 0.98 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -6, scale: 0.98 }}
                    transition={{ duration: 0.16, ease: 'easeOut' }}
                    className="absolute top-2.5 left-3.5 right-3.5 sm:left-5 max-w-[340px] z-30 rounded-2xl border border-gold/30 bg-[#FAF8F3]/95 dark:bg-[#14161B]/95 backdrop-blur-xl shadow-[0_18px_44px_-16px_rgba(45,31,14,0.24)] dark:shadow-[0_22px_52px_-16px_rgba(0,0,0,0.85)] overflow-hidden divide-y divide-gold/15"
                  >
                    <div className="px-4 py-3.5">
                      <div className="flex items-center justify-between gap-3">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="text-sm font-serif font-medium text-[var(--text-primary)] whitespace-nowrap">
                            {T(lang, '大師記憶', 'Master Memory')}
                          </span>
                          <span
                            className={`inline-flex items-center text-[11px] px-2 py-0.5 rounded-full whitespace-nowrap shrink-0 ${
                              portraitEnabled
                                ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400'
                                : 'bg-rose-500/10 text-rose-700 dark:text-rose-400'
                            }`}
                          >
                            {portraitEnabled ? T(lang, '已啟用', 'Active') : T(lang, '已暫停', 'Paused')}
                          </span>
                        </div>
                        <button
                          type="button"
                          role="switch"
                          aria-checked={portraitEnabled}
                          aria-label={portraitEnabled ? T(lang, '暫停記憶', 'Pause Memory') : T(lang, '開啟記憶', 'Enable Memory')}
                          onClick={() => setPortraitEnabled(!portraitEnabled)}
                          className={`relative w-10 h-[22px] rounded-full border transition-colors shrink-0 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-gold/70 ${
                            portraitEnabled
                              ? 'bg-[#261a0b] border-[#261a0b] dark:bg-gold dark:border-gold'
                              : 'bg-foreground/10 border-gold/25'
                          }`}
                        >
                          <span
                            className={`block w-4 h-4 rounded-full transition-transform ${
                              portraitEnabled
                                ? 'translate-x-[19px] bg-[#faf8f0] dark:bg-[#191205]'
                                : 'translate-x-[2px] bg-foreground/50'
                            }`}
                          />
                        </button>
                      </div>
                      <p className="text-xs text-[var(--text-muted)] mt-1.5 leading-relaxed">
                        {portraitEnabled
                          ? T(lang, '記住命盤特質與對話偏好，僅用於個人化解盤，隨時可暫停。', 'Remembers chart traits & preferences for personalized guidance. Pause anytime.')
                          : T(lang, '記憶已暫停，將以單次獨立對話方式回應。', 'Memory paused — operating statelessly per session.')}
                      </p>
                    </div>

                    <div className="px-4 py-3">
                      <div className="flex items-center justify-between gap-3">
                        <span className="text-[11.5px] text-[var(--text-muted)]">
                          {T(lang, '不影響占卜歷史紀錄', 'Reading history is unaffected')}
                        </span>
                        <button
                          type="button"
                          onClick={() => setShowDeleteMemoryConfirm((v) => !v)}
                          className="text-xs font-serif text-rose-700 dark:text-rose-400 hover:underline underline-offset-4 whitespace-nowrap shrink-0 cursor-pointer transition-opacity"
                        >
                          {T(lang, '清除所有記憶', 'Clear all memory')}
                        </button>
                      </div>

                      {showDeleteMemoryConfirm && (
                        <div className="mt-2.5 p-3 rounded-xl bg-rose-500/10 border border-rose-500/25 space-y-2.5">
                          <p className="text-[11.5px] text-rose-700 dark:text-rose-400 leading-relaxed">
                            {T(
                              lang,
                              '將永久刪除大師記住的所有個人偏好與脈絡，無法復原。',
                              'Permanently removes all remembered preferences and context. This cannot be undone.'
                            )}
                          </p>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => { void handleDeleteMemory() }}
                              disabled={deleteMemoryLoading}
                              className="px-3 py-1 rounded-lg bg-rose-600 text-white text-xs font-serif hover:bg-rose-700 disabled:opacity-50 transition-colors cursor-pointer"
                            >
                              {deleteMemoryLoading ? T(lang, '清除中…', 'Clearing…') : T(lang, '確認清除', 'Confirm Clear')}
                            </button>
                            <button
                              type="button"
                              onClick={() => setShowDeleteMemoryConfirm(false)}
                              disabled={deleteMemoryLoading}
                              className="px-2.5 py-1 rounded-lg text-xs font-serif text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
                            >
                              {T(lang, '取消', 'Cancel')}
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  </motion.div>
                </>
              )}
            </AnimatePresence>

            {/* Compact contextual quick-question chips (active on /divination/[type] routes) */}
              {activeOracleMeta && (
                <div className="relative px-3.5 sm:px-5 py-2.5 border-b border-gold/15 shrink-0">
                  <div className="flex flex-wrap gap-1.5">
                    {activeOracleMeta.guidanceChips.map((chip, idx) => (
                      <button
                        key={idx}
                        onClick={() => handleSend(T(lang, chip.tw, chip.en))}
                        disabled={loading}
                        className="text-[11px] px-2.5 py-1 rounded-full border border-[var(--card-border)] hover:border-[var(--gold)] hover:bg-[rgba(212,175,55,0.1)] text-[var(--text-primary)] transition-all text-left flex items-center gap-1 active:scale-95 disabled:opacity-40"
                        style={{ backgroundColor: 'var(--card-bg)' }}
                      >
                        <span className="text-[9px]" style={{ color: 'var(--gold)' }}>✦</span>
                        <span>{T(lang, chip.tw, chip.en)}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Transcript */}
              <div
                ref={scrollRef}
                onScroll={handleScroll}
                className="relative flex-1 overflow-y-auto px-4 sm:px-5 py-5 space-y-4 scrollbar-thin"
                aria-live="polite"
                aria-label="Chat messages"
              >
                {showWelcome && (
                  <div className="pt-2 pb-4">
                    <MasterWelcomeBoard
                      greeting={greeting}
                      viewingReadingQuestions={viewingReadingQuestions}
                      isReadingMode={isReadingMode}
                      temporalInsight={greetingHints.temporalInsight}
                      userProfileSummary={greetingHints.userProfileSummary}
                      temporalContext={greetingHints.temporalContext}
                      lang={langKey(lang)}
                      onSelectSuggestion={handleSend}
                    />
                  </div>
                )}

                {messages.map((msg, i) => (
                  <MessageBubble
                    key={i}
                    msg={msg}
                    isLastMessage={i === messages.length - 1}
                    loading={loading}
                    isEn={isEn}
                    onCtaClick={handleCtaClick}
                    onReadingCardClick={handleReadingCardClick}
                    onStartNewSession={() => { void startNewSession() }}
                    isSelectMode={isSelectMode}
                    isSelected={selectedIndices.has(i)}
                    currentOracleType={currentOracleType}
                    onToggleSelect={() => {
                      setSelectedIndices((prev) => {
                        const next = new Set(prev)
                        if (next.has(i)) next.delete(i)
                        else next.add(i)
                        return next
                      })
                    }}
                  />
                ))}

                {/* Tool running indicator */}
                <AnimatePresence>
                  {toolStatus && (
                    <motion.div
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -4 }}
                      transition={{ duration: 0.3 }}
                      className="flex justify-start"
                      role="status"
                    >
                      <div className="rounded-2xl px-4 py-3" style={{ border: '1px solid var(--border-gold)', background: 'var(--accent-bg)' }}>
                        <div className="flex items-center gap-3">
                          <div className="relative w-5 h-5 flex items-center justify-center">
                            <div
                              className="absolute inset-0 rounded-full"
                              style={{ background: 'var(--gold)', opacity: 0.15, animation: 'toolPulse 1.5s ease infinite' }}
                            />
                            <div className="w-2 h-2 rounded-full" style={{ background: 'var(--gold)' }} />
                          </div>
                          <span className="text-sm font-serif" style={{ color: 'var(--gold)' }}>
                            {toolStatus.label}
                          </span>
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {/* Bottom bar: Selection action bar OR normal input row */}
              {isSelectMode ? (
                <div
                  className="relative px-4 sm:px-5 py-3 flex items-center justify-between gap-3 animate-fadeIn"
                  style={{
                    borderTop: '1px solid var(--card-border)',
                    backgroundColor: 'var(--card-bg)',
                  }}
                >
                  <div className="flex items-center gap-2 sm:gap-3">
                    <button
                      onClick={handleToggleSelectAll}
                      className="text-xs px-3 py-1.5 rounded-lg border border-[var(--card-border)] hover:bg-[rgba(212,175,55,0.08)] transition-all font-serif"
                      style={{ color: 'var(--text-secondary)' }}
                    >
                      {allSelected ? T(lang, '取消全選', 'Deselect all') : T(lang, '全選', 'Select all')}
                    </button>
                    <span className="text-xs font-serif" style={{ color: 'var(--gold)' }}>
                      {T(lang, `已選 ${selectedIndices.size} 條`, `${selectedIndices.size} selected`)}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => {
                        setIsSelectMode(false)
                        setSelectedIndices(new Set())
                      }}
                      className="text-xs px-3 py-1.5 rounded-lg border border-[var(--card-border)] hover:bg-[rgba(212,175,55,0.08)] transition-all"
                      style={{ color: 'var(--text-muted)' }}
                    >
                      {T(lang, '取消', 'Cancel')}
                    </button>
                    <button
                      onClick={handleCopySelected}
                      disabled={selectedIndices.size === 0}
                      className="flex items-center gap-1.5 text-xs px-4 py-1.5 rounded-lg font-medium transition-all disabled:opacity-30 disabled:cursor-not-allowed hover:shadow-[0_0_12px_rgba(212,175,55,0.3)] active:scale-[0.98]"
                      style={{ backgroundColor: 'var(--gold)', color: '#080c17' }}
                    >
                      <CopyIcon size={14} color="#080c17" />
                      <span>{T(lang, '複製記錄', 'Copy Selected')}</span>
                    </button>
                  </div>
                </div>
              ) : (
                <div className="relative px-4 sm:px-5 py-3" style={{ borderTop: '1px solid var(--card-border)' }}>
                  <AnimatePresence>
                    {cooldownLeft > 0 && (
                      <motion.div
                        initial={{ opacity: 0, y: 4 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0 }}
                        role="status"
                        className="mb-2 px-3 py-2 rounded-lg text-xs leading-relaxed"
                        style={{
                          color: 'var(--text-secondary)',
                          border: '1px solid var(--card-border)',
                          background: 'var(--accent-bg)',
                        }}
                      >
                        {T(
                          lang,
                          `剛才的訊息未送出 — 打斷過於頻繁。請等當前回應結束，或約 ${cooldownLeft} 秒後再試。`,
                          `Your last message wasn't sent — too many interruptions. Let the current reply finish, or try again in ~${cooldownLeft}s.`
                        )}
                      </motion.div>
                    )}
                  </AnimatePresence>
                  <div className="flex gap-2 items-end">
                    <textarea
                      ref={inputRef}
                      value={input}
                      onChange={(e) => {
                        setInput(e.target.value)
                        notifyTyping(e.target.value.length)
                      }}
                      onKeyDown={handleKeyDown}
                      onFocus={(e) => {
                        if (needsMemoryGate) {
                          onRequestGate({ kind: 'open' })
                          e.currentTarget.blur()
                        }
                      }}
                      placeholder={
                        activeOracleMeta
                          ? T(
                              lang,
                              `向大師諮詢【${activeOracleMeta.twName}】起盤疑問...`,
                              `Ask Master about this ${activeOracleMeta.enName} casting...`
                            )
                          : T(lang, '請問大師...', 'Ask the Master...')
                      }
                      rows={1}
                      className="flex-1 resize-none rounded-xl px-4 py-2.5 text-base focus:outline-none focus:ring-1 transition-all"
                      style={{
                        color: 'var(--text-primary)',
                        backgroundColor: 'var(--card-bg)',
                        border: '1px solid var(--card-border)',
                        maxHeight: '120px',
                      }}
                      disabled={loading || needsMemoryGate}
                    />
                    <button
                      onClick={() => {
                        if (needsMemoryGate) {
                          onRequestGate({ kind: 'open' })
                          return
                        }
                        handleSend()
                      }}
                      disabled={loading || (!needsMemoryGate && !input.trim())}
                      className="rounded-xl px-4 py-2.5 text-sm font-medium transition-all disabled:opacity-20 hover:shadow-[0_0_15px_rgba(212,175,55,0.3)]"
                      style={{ backgroundColor: 'var(--gold)', color: '#000' }}
                    >
                      {T(lang, '發送', 'Send')}
                    </button>
                  </div>
                </div>
              )}
          </div>

        </motion.div>

        {/* CSS for dot + tool pulse animations */}
        <style jsx global>{`
          @keyframes dotPulse {
            0%, 80%, 100% { opacity: 0.2; transform: scale(0.8); }
            40% { opacity: 1; transform: scale(1); }
          }
          @keyframes toolPulse {
            0%, 100% { transform: scale(1); opacity: 0.15; }
            50% { transform: scale(1.8); opacity: 0; }
          }
          .prose-master p { margin: 0.3em 0; }
          .prose-master strong { font-weight: 600; color: var(--gold); }
          .scrollbar-thin::-webkit-scrollbar { width: 4px; }
          .scrollbar-thin::-webkit-scrollbar-track { background: transparent; }
          .scrollbar-thin::-webkit-scrollbar-thumb { background: var(--text-muted); border-radius: 2px; }
        `}</style>
      </motion.div>
    </AnimatePresence>
  )
}
