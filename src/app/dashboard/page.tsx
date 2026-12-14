'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useSession } from 'next-auth/react'
import { useRouter, useSearchParams } from 'next/navigation'
import toast from 'react-hot-toast'
import type { UserGrowthProfile } from '@/lib/growth/types'
import { publish } from '@/lib/events'
import YinYangIcon from '@/components/YinYangIcon'
import { DivinationIcon, AlertIcon, PlusIcon } from '@/components/DivinationIcons'
import { motion, AnimatePresence } from 'framer-motion'
import { useLang } from '@/components/LanguageContext'
import MysticalLoader from '@/components/MysticalLoader'
import { useMasterChat } from '@/components/master/MasterChatContext'
import { T } from '@/lib/i18n'
import { langKey } from '@/lib/i18n'

const relationLabels: Record<string, { zh: string; en: string }> = {
  spouse: { zh: '配偶', en: 'Spouse' },
  father: { zh: '父親', en: 'Father' },
  mother: { zh: '母親', en: 'Mother' },
  son: { zh: '兒子', en: 'Son' },
  daughter: { zh: '女兒', en: 'Daughter' },
  brother: { zh: '兄弟', en: 'Brother' },
  sister: { zh: '姐妹', en: 'Sister' },
  friend: { zh: '朋友', en: 'Friend' },
  other: { zh: '其他', en: 'Other' },
}


interface Reading {
  id: string
  type: string
  status?: string  // pending | completed | failed
  question: string | null
  result: string
  language: string
  createdAt: string
  targetType?: string
  familyMember?: { relation: string; name: string | null } | null
  rating?: number | null
  shareToken?: string | null
  inputData?: Record<string, unknown>
}

const typeLabels: Record<string, { 'zh-TW': string; en: string }> = {
  bazi: { 'zh-TW': '八字命理', en: 'BaZi' },
  iching: { 'zh-TW': '易經占卜', en: 'I Ching' },
  liuyao: { 'zh-TW': '六爻占卜', en: 'Liu Yao' },
  ziwei: { 'zh-TW': '紫微斗數', en: 'Zi Wei' },
  qimen: { 'zh-TW': '奇門遁甲', en: 'Qi Men' },
  meihua: { 'zh-TW': '梅花易數', en: 'Mei Hua' },
  fengshui: { 'zh-TW': '風水佈局', en: 'Feng Shui' },
  other: { 'zh-TW': '其他', en: 'Others' },
}

const shichenLabels: Record<string, { 'zh-TW': string; en: string }> = {
  zi_early: { 'zh-TW': '早子時', en: 'Early Zi' },
  chou: { 'zh-TW': '丑時', en: 'Chou' },
  yin: { 'zh-TW': '寅時', en: 'Yin' },
  mao: { 'zh-TW': '卯時', en: 'Mao' },
  chen: { 'zh-TW': '辰時', en: 'Chen' },
  si: { 'zh-TW': '巳時', en: 'Si' },
  wu: { 'zh-TW': '午時', en: 'Wu' },
  wei: { 'zh-TW': '未時', en: 'Wei' },
  shen: { 'zh-TW': '申時', en: 'Shen' },
  you: { 'zh-TW': '酉時', en: 'You' },
  xu: { 'zh-TW': '戌時', en: 'Xu' },
  hai: { 'zh-TW': '亥時', en: 'Hai' },
  zi_late: { 'zh-TW': '晚子時', en: 'Late Zi' },
}

/**
 * Build a single dot-separated subject-info line from a reading's inputData
 * (date · time · place · gender). Returns null when no birth fields are
 * present — caller decides the fallback (e.g. event-only readings without
 * a subject still show the question inline beside the title).
 */
function formatSubjectInfo(
  inputData: Record<string, unknown> | undefined,
  lang: 'zh-TW' | 'en',
): string | null {
  if (!inputData) return null
  const parts: string[] = []

  const birthDate = inputData.birthDate as string | undefined
  if (birthDate) {
    parts.push(
      inputData.lunarToggle === 'lunar'
        ? T(lang, `${birthDate}（農曆）`, `${birthDate} (Lunar)`)
        : birthDate,
    )
  }

  if (inputData.timeMode === 'precise' && inputData.exactTime) {
    parts.push(String(inputData.exactTime))
  } else if (inputData.birthTime) {
    const key = String(inputData.birthTime)
    const label = shichenLabels[key]
    parts.push(label ? label[lang] : key)
  }

  if (inputData.birthPlace) parts.push(String(inputData.birthPlace))

  const g = inputData.gender as string | undefined
  if (g === 'male') parts.push(T(lang, '男', 'M'))
  else if (g === 'female') parts.push(T(lang, '女', 'F'))

  return parts.length > 0 ? parts.join(' · ') : null
}

/**
 * Extracts a concise single-line preview from reading JSON for event-only
 * readings that have neither a user question nor birth subject fields.
 */
function extractResultPreview(r: Reading, lang: string): string {
  try {
    const parsed = JSON.parse(r.result)
    if (parsed.paipanOnly) {
      return T(lang, '只排盤（無 AI 解盤）', 'Chart calculation only (no AI reading)')
    }
    const summary =
      parsed.sections?.overview ||
      parsed.sections?.overall ||
      parsed.sections?.situation ||
      parsed.interpretation ||
      (parsed.outcome ? `${parsed.palace?.inquiry || ''} → ${parsed.outcome}` : '') ||
      ''
    return summary
      ? summary.slice(0, 90)
      : T(lang, '點擊查看完整解讀', 'Click to view full reading')
  } catch {
    return r.result ? r.result.slice(0, 90) : T(lang, '點擊查看完整解讀', 'Click to view full reading')
  }
}

export default function DashboardPage() {
  const { data: session, status } = useSession()
  const { lang } = useLang()
  const router = useRouter()
  const searchParams = useSearchParams()
  const [readings, setReadings] = useState<Reading[]>([])
  const [loading, setLoading] = useState(true)
  const [activeTypeFilter, setActiveTypeFilter] = useState<string | null>(null)
  const [searchQuery, setSearchQuery] = useState('')
  const [visibleCount, setVisibleCount] = useState(15)
  const [deletingIds, setDeletingIds] = useState<Set<string>>(new Set())
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null)
  const { setShape: setMasterShape, enabled: masterEnabled } = useMasterChat()
  const [growth, setGrowth] = useState<UserGrowthProfile | null>(null)

  useEffect(() => {
    if (session?.user) {
      fetch('/api/user/growth')
        .then(r => r.ok ? r.json() : null)
        .then(setGrowth)
        .catch(() => {})
    }
  }, [session])



  useEffect(() => {
    if (status === 'unauthenticated') router.push('/login')
  }, [status, router])

  // /start funnel completion lands here with `?fromFunnel=1` — auto-open
  // the master chat so the user sees their View-4 conversation continue
  // seamlessly into their now-real account. Fires once when the master
  // provider has finished mounting (`enabled` becomes true after auth).
  useEffect(() => {
    if (searchParams.get('fromFunnel') === '1' && masterEnabled) {
      setMasterShape('expanded')
    }
  }, [searchParams, masterEnabled, setMasterShape])

  useEffect(() => {
    if (session) {
      fetch('/api/readings')
        .then(r => r.json())
        .then(data => { setReadings(data.readings || []); setLoading(false) })
    }
  }, [session])

  // Deep-link: when arriving with `?reading={id}` (e.g. from a Master
  // chat reading-card click), open that reading on its own page.
  useEffect(() => {
    const targetId = searchParams.get('reading')
    if (targetId) router.replace(`/reading/${targetId}`)
  }, [searchParams, router])

  // Auto-poll all pending readings to keep their status badges fresh
  useEffect(() => {
    const pendingReadings = readings.filter(r => r.status === 'pending')
    if (pendingReadings.length === 0) return

    const interval = setInterval(async () => {
      for (const pr of pendingReadings) {
        try {
          const res = await fetch(`/api/readings/${pr.id}`)
          if (!res.ok) continue
          const data = await res.json()
          if (data.reading?.status !== 'pending') {
            setReadings(prev => prev.map(r => r.id === pr.id ? { ...r, ...data.reading } : r))
            // Surface the transition — the user may be looking elsewhere on
            // this page and would otherwise only notice the badge change.
            if (data.reading?.status === 'completed') {
              toast.success(
                T(lang, '您的解讀已完成 — 點擊卡片查看。', 'Your reading is ready — tap it to view.'),
                { duration: 5000 },
              )
            } else if (data.reading?.status === 'failed') {
              toast.error(
                T(lang, '有一筆解讀生成失敗，機緣已退還。', 'A reading failed to generate. Karma was refunded.'),
                { duration: 5000 },
              )
            }
          }
        } catch { /* ignore */ }
      }
    }, 15000)

    return () => clearInterval(interval)
  }, [readings, lang])

  const deleteReading = async (id: string) => {
    // Mark as deleting so the card shows a loading overlay while the request
    // is in flight — the card is NOT removed until the API confirms success,
    // so a backend failure leaves the card in place with an error toast.
    setDeletingIds(prev => new Set(prev).add(id))
    try {
      const res = await fetch(`/api/readings/${id}`, { method: 'DELETE' })
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      // Success — drop the card. AnimatePresence handles the exit animation.
      setReadings(r => r.filter(x => x.id !== id))
      // Notify the master chat widget so its greeting (命盤 — 八字、紫微…)
      // refreshes immediately. Without this, the widget would keep showing
      // the deleted chart type until the next expand-triggered refetch.
      publish('xuanji:readingsChanged')
    } catch {
      toast.error(T(lang, '刪除失敗，請稍後再試', 'Delete failed, please try again'))
    } finally {
      setDeletingIds(prev => {
        const next = new Set(prev)
        next.delete(id)
        return next
      })
    }
  }

  // C1: filter by type + inline search + paginate
  const normalizedQuery = searchQuery.trim().toLowerCase()
  const filteredReadings = readings.filter(r => {
    if (activeTypeFilter && r.type !== activeTypeFilter) return false
    if (!normalizedQuery) return true
    const typeLabel = typeLabels[r.type]?.[langKey(lang)] || r.type
    const subject = formatSubjectInfo(r.inputData, langKey(lang)) || ''
    const dateStr = new Date(r.createdAt).toLocaleDateString(T(lang, 'zh-TW', 'en-US'))
    const hay = `${r.question || ''} ${subject} ${typeLabel} ${dateStr}`.toLowerCase()
    return hay.includes(normalizedQuery)
  })
  const visibleReadings = filteredReadings.slice(0, visibleCount)
  const hasMoreReadings = filteredReadings.length > visibleCount

  if (status === 'loading' || loading) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <MysticalLoader lang={lang} variant="page" />
      </div>
    )
  }

  return (
    <div className="flex-1 py-6 sm:py-10 px-4 sm:px-6 max-w-4xl mx-auto w-full overflow-x-hidden">
      {/* ─── 1. Frameless Header + Integrated Cultivation Line (no duplicate divider) ─── */}
      <motion.header
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        className="mb-5"
      >
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-1.5 min-w-0">
            <div className="flex items-baseline gap-3">
              <h1 className="text-2xl sm:text-[26px] font-serif font-semibold tracking-wider text-gold">
                {T(lang, '占卜歷史', 'Reading History')}
              </h1>
              <span className="text-xs text-foreground/60 font-sans tabular-nums">
                {T(lang, `共 ${readings.length} 條`, `${readings.length} total`)}
              </span>
            </div>

            {growth && (
              <div className="flex items-center flex-wrap gap-x-2.5 gap-y-1 text-xs font-serif">
                <span className="inline-flex items-center gap-1.5 text-foreground/85">
                  <span className="px-1.5 py-0.5 rounded text-[11px] bg-gold/10 border border-gold/25 text-gold leading-none">
                    {growth.currentRealm.badge}
                  </span>
                  <span>{growth.currentRealm.title[langKey(lang)]}</span>
                </span>
                <span className="font-mono text-[11.5px] text-foreground/60 tabular-nums">
                  {growth.xp.toLocaleString()} XP
                </span>
                {growth.nextRealm && (
                  <span className="hidden sm:inline text-[11.5px] text-foreground/55 font-sans">
                    · {T(lang, `距下階 ${growth.xpToNextLevel} XP`, `${growth.xpToNextLevel} XP to next`)}
                  </span>
                )}
                <span className="text-gold/30" aria-hidden="true">·</span>
                <Link
                  href="/profile?tab=growth"
                  className="text-gold hover:underline underline-offset-4 transition-colors"
                >
                  {T(lang, '修為圖譜 →', 'Mastery →')}
                </Link>
              </div>
            )}
          </div>

          <Link
            href="/divination"
            className="self-start sm:self-auto inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs sm:text-sm font-serif tracking-wider font-semibold bg-[#261a0b] text-[#faf8f0] dark:bg-gold dark:text-[#191205] hover:opacity-90 active:scale-[0.98] transition-all shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-gold/80"
          >
            <PlusIcon size={13} />
            <span>{T(lang, '新占卜', 'New Reading')}</span>
          </Link>
        </div>
      </motion.header>

      {/* ─── 2. Single Underline Filter Bar + Inline Quiet Search ─── */}
      {readings.length > 0 && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-5 border-b border-gold/15 mb-5">
          <div className="flex items-center gap-5 sm:gap-6 overflow-x-auto pb-2.5 scrollbar-hide text-xs font-serif">
            <button
              type="button"
              onClick={() => { setActiveTypeFilter(null); setVisibleCount(15) }}
              className={`pb-2.5 -mb-[11px] whitespace-nowrap cursor-pointer transition-colors shrink-0 border-b-2 ${
                !activeTypeFilter
                  ? 'border-gold text-gold font-semibold'
                  : 'border-transparent text-foreground/65 hover:text-foreground font-normal'
              }`}
            >
              <span>{T(lang, '全部', 'All')}</span>
              <span className={`ml-1 text-[11px] font-mono tabular-nums ${!activeTypeFilter ? 'text-gold/80' : 'text-foreground/50'}`}>
                {readings.length}
              </span>
            </button>
            {Object.entries(typeLabels)
              .filter(([key]) => key !== 'other' && readings.some(r => r.type === key))
              .map(([key, label]) => {
                const count = readings.filter(r => r.type === key).length
                const active = activeTypeFilter === key
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => { setActiveTypeFilter(active ? null : key); setVisibleCount(15) }}
                    className={`pb-2.5 -mb-[11px] whitespace-nowrap cursor-pointer transition-colors shrink-0 border-b-2 ${
                      active
                        ? 'border-gold text-gold font-semibold'
                        : 'border-transparent text-foreground/65 hover:text-foreground font-normal'
                    }`}
                  >
                    <span>{T(lang, label['zh-TW'], label.en)}</span>
                    <span className={`ml-1 text-[11px] font-mono tabular-nums ${active ? 'text-gold/80' : 'text-foreground/50'}`}>
                      {count}
                    </span>
                  </button>
                )
              })}
          </div>

          <div className="relative pb-2 sm:pb-1.5 sm:w-52 shrink-0">
            <svg
              className="w-3.5 h-3.5 text-foreground/50 absolute left-3 top-[13px] sm:top-[11px] pointer-events-none"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
              aria-hidden="true"
            >
              <circle cx="11" cy="11" r="7" />
              <path d="M20 20l-3.5-3.5" strokeLinecap="round" />
            </svg>
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => { setSearchQuery(e.target.value); setVisibleCount(15) }}
              placeholder={T(lang, '搜尋問題或日期…', 'Search readings…')}
              aria-label={T(lang, '搜尋占卜記錄', 'Search readings')}
              className="w-full pl-8 pr-3 py-1.5 rounded-xl text-xs font-serif bg-surface/80 border border-gold/20 text-foreground placeholder:text-foreground/45 focus:outline-none focus:border-gold/55 transition-colors"
            />
          </div>
        </div>
      )}

      {/* ─── 3. Unified Sanctuary Scroll Ledger (Direction 1) ─── */}
      {readings.length === 0 ? (
        <div className="oriental-sanctuary-card p-12 text-center text-foreground/60 font-serif">
          <div className="mb-4 flex justify-center"><YinYangIcon size={44} /></div>
          <p className="text-sm text-foreground/85">{T(lang, '還沒有占卜記錄', 'No readings yet')}</p>
          <p className="text-xs mt-2 text-foreground/55">
            {T(lang, '從一次八字或易經占卜開始，探索您的命盤。', 'Start with a BaZi or I Ching reading to explore your chart.')}
          </p>
          <button
            type="button"
            onClick={() => router.push('/divination')}
            className="mt-6 px-5 py-2.5 rounded-xl font-serif font-semibold text-xs sm:text-sm tracking-wider bg-[#261a0b] text-[#faf8f0] dark:bg-gold dark:text-[#191205] hover:opacity-90 transition-all cursor-pointer"
          >
            {T(lang, '開始占卜 →', 'Start a reading →')}
          </button>
        </div>
      ) : filteredReadings.length === 0 ? (
        <div className="oriental-sanctuary-card p-10 text-center space-y-3 font-serif">
          <p className="text-sm text-foreground/70">
            {T(lang, '沒有符合條件的占卜記錄', 'No matching readings found')}
          </p>
          <button
            type="button"
            onClick={() => { setSearchQuery(''); setActiveTypeFilter(null) }}
            className="text-xs text-gold hover:underline underline-offset-4 cursor-pointer"
          >
            {T(lang, '清除篩選條件', 'Clear filters')}
          </button>
        </div>
      ) : (
        <div>
          <div className="oriental-sanctuary-card overflow-hidden">
            <AnimatePresence mode="popLayout" initial={false}>
              {visibleReadings.map((r, i) => {
                const isDeleting = deletingIds.has(r.id)
                const typeLabel = typeLabels[r.type]?.[langKey(lang)] || r.type
                const subject = formatSubjectInfo(r.inputData, langKey(lang))
                const fallbackPreview =
                  r.status === 'pending'
                    ? T(lang, '正在為您解讀命盤...', 'Your reading is being generated...')
                    : r.status === 'failed'
                      ? T(lang, '解讀生成失敗，可重新嘗試。', 'This reading failed to generate. You may retry.')
                      : !r.question && !subject
                        ? extractResultPreview(r, lang)
                        : null

                const headline = r.question || subject || fallbackPreview || typeLabel
                const metaParts: string[] = [typeLabel]
                if (r.question && subject) metaParts.push(subject)
                else if (r.status === 'pending' && (r.question || subject)) {
                  metaParts.push(T(lang, '解讀中...', 'Processing...'))
                } else if (r.status === 'failed' && (r.question || subject)) {
                  metaParts.push(T(lang, '解讀失敗', 'Failed'))
                }

                return (
                  <motion.div
                    key={r.id}
                    id={`reading-${r.id}`}
                    layout
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: isDeleting ? 0.5 : 1, y: 0 }}
                    exit={{ opacity: 0, x: 24, transition: { duration: 0.2 } }}
                    transition={{ delay: Math.min(i * 0.025, 0.2) }}
                    className={`relative scroll-mt-24 group ${i > 0 ? 'border-t border-gold/15' : ''}`}
                  >
                    {isDeleting && (
                      <div className="absolute inset-0 bg-black/35 backdrop-blur-[1px] flex items-center justify-center z-20 pointer-events-none">
                        <span className="flex items-center gap-2 text-xs text-rose-300 font-serif">
                          <span className="inline-block w-3.5 h-3.5 border-2 border-rose-300 border-t-transparent rounded-full animate-spin" />
                          {T(lang, '刪除中…', 'Deleting…')}
                        </span>
                      </div>
                    )}

                    <div
                      role="button"
                      tabIndex={isDeleting ? -1 : 0}
                      onClick={() => { if (!isDeleting) router.push(`/reading/${r.id}`) }}
                      onKeyDown={(e) => {
                        if (!isDeleting && (e.key === 'Enter' || e.key === ' ')) {
                          e.preventDefault()
                          router.push(`/reading/${r.id}`)
                        }
                      }}
                      className={`w-full text-left px-4 sm:px-6 py-3.5 sm:py-4 flex items-center justify-between gap-4 cursor-pointer hover:bg-gold/5 transition-colors focus:outline-none focus-visible:bg-gold/10 ${
                        r.status === 'pending' ? 'animate-pulse' : ''
                      }`}
                    >
                      <div className="flex items-center gap-3.5 min-w-0">
                        <span className="w-9 h-9 rounded-xl bg-gold/5 border border-gold/15 group-hover:border-gold/35 flex items-center justify-center shrink-0 text-gold transition-colors">
                          <DivinationIcon type={r.type} size={18} />
                        </span>
                        <div className="min-w-0">
                          <div className="flex items-center flex-wrap gap-x-2 gap-y-1">
                            <span className="text-sm font-serif font-medium text-foreground truncate">
                              {headline}
                            </span>
                            {r.targetType === 'family' && r.familyMember && (
                              <span className="px-1.5 py-0.5 rounded text-[10px] bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 font-serif shrink-0">
                                {T(
                                  lang,
                                  `為${relationLabels[r.familyMember.relation]?.zh || r.familyMember.relation}${r.familyMember.name ? `（${r.familyMember.name}）` : ''}`,
                                  `For ${relationLabels[r.familyMember.relation]?.en || r.familyMember.relation}${r.familyMember.name ? ` (${r.familyMember.name})` : ''}`,
                                )}
                              </span>
                            )}
                            {r.status === 'pending' && (
                              <span className="px-1.5 py-0.5 rounded text-[10px] bg-gold/15 text-gold font-serif shrink-0">
                                {T(lang, '解讀中', 'Processing')}
                              </span>
                            )}
                            {r.status === 'failed' && (
                              <span className="px-1.5 py-0.5 rounded text-[10px] bg-rose-500/10 text-rose-600 dark:text-rose-400 font-serif inline-flex items-center gap-1 shrink-0">
                                <AlertIcon size={10} />
                                <span>{T(lang, '失敗', 'Failed')}</span>
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-foreground/60 font-serif mt-0.5 truncate">
                            {metaParts.join(' · ')}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-3 shrink-0 text-xs">
                        {r.rating && (
                          <span className="hidden sm:inline text-gold/80 tracking-tighter" title={`${r.rating}/5`}>
                            {'★'.repeat(r.rating)}
                          </span>
                        )}
                        <span className="font-mono text-xs text-foreground/60 tabular-nums">
                          {new Date(r.createdAt).toLocaleDateString(T(lang, 'zh-TW', 'en-US'))}
                        </span>
                        {confirmDeleteId === r.id ? (
                          <span className="flex items-center gap-2" onClick={e => e.stopPropagation()}>
                            <button
                              type="button"
                              onClick={() => { deleteReading(r.id); setConfirmDeleteId(null) }}
                              className="text-rose-600 dark:text-rose-400 hover:underline text-xs font-serif font-medium px-1 cursor-pointer"
                            >
                              {T(lang, '刪除', 'Delete')}
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="text-foreground/60 hover:text-foreground text-xs font-serif px-1 cursor-pointer"
                            >
                              {T(lang, '取消', 'Cancel')}
                            </button>
                          </span>
                        ) : (
                          <span className="inline-flex items-center justify-end gap-1.5 min-w-[34px]">
                            <button
                              type="button"
                              onClick={e => { e.stopPropagation(); setConfirmDeleteId(r.id) }}
                              disabled={isDeleting}
                              aria-label={T(lang, '刪除記錄', 'Delete reading')}
                              className="text-foreground/45 sm:opacity-0 sm:group-hover:opacity-100 focus-visible:opacity-100 hover:text-rose-500 transition-all text-xs px-1 cursor-pointer disabled:opacity-40 disabled:cursor-wait"
                            >
                              ✕
                            </button>
                            <span
                              aria-hidden="true"
                              className="text-gold/40 group-hover:text-gold group-hover:translate-x-0.5 transition-all text-xs font-sans"
                            >
                              →
                            </span>
                          </span>
                        )}
                      </div>
                    </div>
                  </motion.div>
                )
              })}
            </AnimatePresence>
          </div>

          {hasMoreReadings && (
            <div className="flex justify-center mt-6">
              <button
                type="button"
                onClick={() => setVisibleCount(c => c + 15)}
                className="px-6 py-2 rounded-xl text-xs sm:text-sm font-serif text-gold bg-surface/80 border border-gold/25 hover:border-gold/55 hover:bg-gold/10 transition-all cursor-pointer"
              >
                {T(
                  lang,
                  `載入更多（還有 ${filteredReadings.length - visibleCount} 條）`,
                  `Load more (${filteredReadings.length - visibleCount} remaining)`
                )}
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
