'use client'

import { useEffect, useState, useCallback } from 'react'
import { useSession } from 'next-auth/react'
import { useRouter, useSearchParams } from 'next/navigation'
import Link from 'next/link'
import toast from 'react-hot-toast'
import { useLang } from '@/components/LanguageContext'
import MysticalLoader from '@/components/MysticalLoader'
import BackButton from '@/components/BackButton'
import BirthplaceInput from '@/components/BirthplaceInput'
import { catchAndReport } from '@/lib/errorReporter'
import { publish, subscribe } from '@/lib/events'
import FamilyTab from './_tabs/FamilyTab'
import GrowthTab from './_tabs/GrowthTab'
import type { FamilyMemberData } from './_components/FamilyDrawer'
import { T, formatDate } from '@/lib/i18n'
import { AlertIcon, CheckSealIcon } from '@/components/DivinationIcons'

interface FamilyMember {
  id: string
  relation: string
  relationDetail: string | null
  name: string | null
  birthDate: string | null
  birthTime: string | null
  birthPlace: string | null
  gender: string | null
  calendarType: string | null
  timeMode: string | null
  exactTime: string | null
  birthLat: number | null
  birthLng: number | null
  birthEnvironment: string | null
}

const shichen = [
  { value: 'zi_early', zh: '早子時 (00:00-01:00)', en: 'Early Zi (00:00-01:00)' },
  { value: 'chou', zh: '丑時 (01:00-03:00)', en: 'Chou (01:00-03:00)' },
  { value: 'yin', zh: '寅時 (03:00-05:00)', en: 'Yin (03:00-05:00)' },
  { value: 'mao', zh: '卯時 (05:00-07:00)', en: 'Mao (05:00-07:00)' },
  { value: 'chen', zh: '辰時 (07:00-09:00)', en: 'Chen (07:00-09:00)' },
  { value: 'si', zh: '巳時 (09:00-11:00)', en: 'Si (09:00-11:00)' },
  { value: 'wu', zh: '午時 (11:00-13:00)', en: 'Wu (11:00-13:00)' },
  { value: 'wei', zh: '未時 (13:00-15:00)', en: 'Wei (13:00-15:00)' },
  { value: 'shen', zh: '申時 (15:00-17:00)', en: 'Shen (15:00-17:00)' },
  { value: 'you', zh: '酉時 (17:00-19:00)', en: 'You (17:00-19:00)' },
  { value: 'xu', zh: '戌時 (19:00-21:00)', en: 'Xu (19:00-21:00)' },
  { value: 'hai', zh: '亥時 (21:00-23:00)', en: 'Hai (21:00-23:00)' },
  { value: 'zi_late', zh: '晚子時 (23:00-00:00)', en: 'Late Zi (23:00-00:00)' },
]

type TabKey = 'personal' | 'growth' | 'family' | 'credits' | 'account'

const TABS: { key: TabKey; zh: string; en: string }[] = [
  { key: 'personal', zh: '個人與生辰', en: 'Personal' },
  { key: 'growth', zh: '術數修為', en: 'Mastery' },
  { key: 'family', zh: '家人檔案', en: 'Family' },
  { key: 'credits', zh: '機緣與訂單', en: 'Karma' },
  { key: 'account', zh: '帳號與安全', en: 'Account' },
]

function StarIcon({ filled }: { filled: boolean }) {
  return (
    <svg
      width={18}
      height={18}
      viewBox="0 0 24 24"
      fill={filled ? 'currentColor' : 'none'}
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={filled ? 'text-gold' : 'text-foreground/25'}
      aria-hidden="true"
    >
      <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
    </svg>
  )
}

export default function ProfilePage() {
  const { data: session, status } = useSession()
  const { lang, setLang } = useLang()
  const router = useRouter()
  const searchParams = useSearchParams()
  const tabFromQuery = searchParams?.get('tab') as TabKey | null
  const [activeTab, setActiveTab] = useState<TabKey>(
    tabFromQuery && ['personal', 'growth', 'family', 'credits', 'account'].includes(tabFromQuery)
      ? tabFromQuery
      : 'personal'
  )

  useEffect(() => {
    const tabParam = searchParams?.get('tab') as TabKey | null
    if (tabParam && ['personal', 'growth', 'family', 'credits', 'account'].includes(tabParam)) {
      setActiveTab(tabParam)
    }
  }, [searchParams])

  const [form, setForm] = useState({
    name: '',
    birthDate: '',
    birthTime: '',
    birthPlace: '',
    gender: '',
    language: 'zh-TW',
    timeMode: 'fuzzy' as 'fuzzy' | 'precise',
    calendarType: 'solar' as 'solar' | 'lunar',
    newPassword: '',
    currentPassword: '',
  })
  const [saving, setSaving] = useState(false)
  const [fbRating, setFbRating] = useState(0)
  const [fbText, setFbText] = useState('')
  const [fbSending, setFbSending] = useState(false)
  const [fbSent, setFbSent] = useState(false)
  const [fbHistory, setFbHistory] = useState<{ id: string; rating: number | null; feedback: string; createdAt: string }[]>([])
  const [familyMembers, setFamilyMembers] = useState<FamilyMember[]>([])
  const [credits, setCredits] = useState<{ credits: number } | null>(null)
  const [hasPassword, setHasPassword] = useState<boolean>(true)
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false)
  const [deletePassword, setDeletePassword] = useState('')
  const [deleteLoading, setDeleteLoading] = useState(false)
  const [deleteEmailSent, setDeleteEmailSent] = useState(false)
  const [portraitEnabled, setPortraitEnabled] = useState(true)
  const [portraitToggling, setPortraitToggling] = useState(false)
  const [showDeleteMemoryConfirm, setShowDeleteMemoryConfirm] = useState(false)
  const [deleteMemoryLoading, setDeleteMemoryLoading] = useState(false)
  const [creditLogs, setCreditLogs] = useState<{ id: string; action: string; amount: number; balance: number; source: string; note: string | null; createdAt: string }[]>([])
  const [creditLogPage, setCreditLogPage] = useState(1)
  const [creditLogPages, setCreditLogPages] = useState(1)
  const [creditLogLoading, setCreditLogLoading] = useState(false)
  const [userPayments, setUserPayments] = useState<{ id: string; stripeSessionId: string | null; packId: string | null; amount: number; currency: string; credits: number; status: string; note: string | null; createdAt: string }[]>([])
  const [isPaidUser, setIsPaidUser] = useState(false)
  const [paidAtDate, setPaidAtDate] = useState<string | null>(null)

  useEffect(() => {
    return subscribe('xuanji:portraitEnabledChanged', (detail) => {
      if (typeof detail?.enabled === 'boolean') {
        setPortraitEnabled(detail.enabled)
      }
    })
  }, [])

  const handleToggleMemory = useCallback(async () => {
    if (portraitToggling) return
    const next = !portraitEnabled
    setPortraitEnabled(next)
    setPortraitToggling(true)
    try {
      const res = await fetch('/api/profile/portrait/enabled', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ enabled: next }),
      })
      if (!res.ok) throw new Error('toggle failed')
      publish('xuanji:portraitEnabledChanged', { enabled: next })
      toast.success(next ? T(lang, '大師記憶已啟用', 'Master memory enabled') : T(lang, '大師記憶已暫停', 'Master memory paused'))
    } catch {
      setPortraitEnabled(!next)
      toast.error(T(lang, '更新失敗', 'Update failed'))
    } finally {
      setPortraitToggling(false)
    }
  }, [lang, portraitEnabled, portraitToggling])

  const handleDeleteAccount = useCallback(async () => {
    if (hasPassword && !deletePassword) return
    setDeleteLoading(true)
    try {
      const res = await fetch('/api/profile/delete', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: hasPassword ? deletePassword : undefined }),
      })
      if (res.ok) {
        setDeleteEmailSent(true)
        setShowDeleteConfirm(false)
        setDeletePassword('')
      } else {
        const data = await res.json()
        toast.error(data.error === 'Invalid password'
          ? T(lang, '密碼錯誤', 'Invalid password')
          : data.error === 'Failed to send email'
          ? T(lang, '郵件發送失敗，請稍後再試', 'Failed to send email, please try again later')
          : T(lang, '刪除失敗', 'Delete failed'))
      }
    } catch {
      toast.error(T(lang, '操作失敗', 'Operation failed'))
    } finally {
      setDeleteLoading(false)
    }
  }, [hasPassword, deletePassword, lang])

  const handleDeleteMemory = useCallback(async () => {
    setDeleteMemoryLoading(true)
    try {
      const res = await fetch('/api/profile/portrait', { method: 'DELETE' })
      if (res.ok) {
        toast.success(T(lang, '大師記憶已刪除', 'Master memory deleted'))
        setShowDeleteMemoryConfirm(false)
      } else {
        toast.error(T(lang, '刪除失敗', 'Delete failed'))
      }
    } catch {
      toast.error(T(lang, '操作失敗', 'Operation failed'))
    } finally {
      setDeleteMemoryLoading(false)
    }
  }, [lang])

  useEffect(() => {
    if (status === 'unauthenticated') router.push('/login')
  }, [status, router])

  useEffect(() => {
    if (session) {
      fetch('/api/profile').then(r => r.json()).then(data => {
        if (!data.error) {
          setForm(f => ({
            ...f,
            name: data.name || '',
            birthDate: data.birthDate || '',
            birthTime: data.birthTime || '',
            birthPlace: data.birthPlace || '',
            gender: data.gender || '',
            language: data.language || 'zh-TW',
            timeMode: data.timeMode || 'fuzzy',
            calendarType: data.calendarType || 'solar',
          }))
          if (typeof data.hasPassword === 'boolean') setHasPassword(data.hasPassword)
          if (typeof data.isPaid === 'boolean') setIsPaidUser(data.isPaid)
          if (data.paidAt) setPaidAtDate(data.paidAt)
          if (typeof data.portraitEnabled === 'boolean') setPortraitEnabled(data.portraitEnabled)
        }
      }).catch(catchAndReport('/api/profile'))

      fetch('/api/family-members').then(r => r.json()).then(data => setFamilyMembers(data.members || [])).catch(catchAndReport('/api/family-members'))
      fetch('/api/site-feedback').then(r => r.json()).then(data => setFbHistory(data.feedbacks || [])).catch(catchAndReport('/api/site-feedback'))
      fetch('/api/credits').then(r => r.json()).then(data => setCredits(data)).catch(catchAndReport('/api/credits'))
      fetch('/api/credits/history').then(r => r.json()).then(data => {
        setCreditLogs(data.logs || [])
        setCreditLogPages(data.pages || 1)
      }).catch(catchAndReport('/api/credits/history'))
      fetch('/api/user/payments').then(r => r.json()).then(data => {
        if (data.payments) setUserPayments(data.payments)
        if (typeof data.isPaid === 'boolean') setIsPaidUser(data.isPaid)
        if (data.paidAt) setPaidAtDate(data.paidAt)
      }).catch(catchAndReport('/api/user/payments'))
    }
  }, [session])

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    const res = await fetch('/api/profile', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(form),
    })
    setSaving(false)
    if (res.ok) {
      toast.success(T(lang, '儲存成功', 'Saved'))
      setForm(f => ({ ...f, currentPassword: '', newPassword: '' }))
      if (form.language === 'zh-TW' || form.language === 'en') setLang(form.language as 'zh-TW' | 'en')
    } else {
      const d = await res.json()
      toast.error(d.error || 'Error')
    }
  }

  const inputCls =
    'w-full px-3.5 py-2.5 bg-background/70 dark:bg-background/50 border border-gold/20 rounded-xl text-sm text-foreground focus:outline-none focus:border-gold transition-colors'
  const labelCls = 'block text-foreground/65 text-xs mb-1.5 font-serif'
  const primaryBtnCls =
    'px-5 py-2.5 rounded-xl font-serif font-medium text-sm bg-[#261a0b] text-[#faf8f0] dark:bg-gold dark:text-[#191205] hover:opacity-90 transition-opacity disabled:opacity-40 cursor-pointer'
  const outlineBtnCls =
    'px-4 py-2 rounded-xl text-xs sm:text-sm font-serif border border-gold/25 text-foreground/85 hover:border-gold hover:text-gold hover:bg-gold/5 transition-colors cursor-pointer'
  const dangerGhostCls =
    'px-4 py-2 rounded-xl text-xs sm:text-sm font-serif border border-rose-500/30 text-rose-700 dark:text-rose-400 hover:bg-rose-500/10 transition-colors cursor-pointer'

  if (status === 'loading') {
    return (
      <div className="flex-1 flex items-center justify-center">
        <MysticalLoader lang={lang} variant="page" />
      </div>
    )
  }

  return (
    <div className="flex-1 py-6 sm:py-9 px-4 w-full max-w-3xl mx-auto">
      {/* Unified Top-Left Minimal Back */}
      <div className="mb-4">
        <BackButton fallbackHref="/divination" />
      </div>

      {/* Compact Frameless Identity Header */}
      <header className="flex items-center gap-3.5 mb-6">
        <div className="w-11 h-11 rounded-full border border-gold/35 bg-gold/10 flex items-center justify-center text-lg font-serif font-medium text-gold shrink-0">
          {session?.user?.name?.[0] || '玄'}
        </div>
        <div className="min-w-0">
          <div className="flex items-center flex-wrap gap-2">
            <h1 className="text-xl sm:text-2xl font-serif text-gold font-medium tracking-wide">
              {T(lang, '個人檔案', 'Profile')}
            </h1>
            {isPaidUser && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-serif bg-gold/10 text-gold border border-gold/30">
                <span>✦</span>
                <span>{T(lang, '尊享緣主', 'VIP Patron')}</span>
              </span>
            )}
          </div>
          {session?.user?.email && (
            <p className="text-foreground/55 text-xs mt-0.5 truncate">
              {session.user.email}
              {isPaidUser && paidAtDate && (
                <span className="ml-2 tabular-nums text-foreground/45">
                  · {T(lang, '自', 'Since')} {new Date(paidAtDate).toLocaleDateString(T(lang, 'zh-TW', 'en-US'))}
                </span>
              )}
            </p>
          )}
        </div>
      </header>

      {/* Minimalist Hairline Underline Tabs (consistent with /dashboard) */}
      <nav aria-label={T(lang, '個人中心分類', 'Profile sections')} className="flex items-center gap-5 sm:gap-7 overflow-x-auto border-b border-gold/15 mb-6">
        {TABS.map(tab => {
          const active = activeTab === tab.key
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => setActiveTab(tab.key)}
              className={`relative pb-3 text-sm font-serif whitespace-nowrap transition-colors cursor-pointer ${
                active
                  ? 'text-gold font-medium after:content-[\'\'] after:absolute after:left-0 after:right-0 after:-bottom-px after:h-[1.5px] after:bg-gold after:rounded-full'
                  : 'text-foreground/60 hover:text-foreground'
              }`}
            >
              <span>{T(lang, tab.zh, tab.en)}</span>
              {tab.key === 'family' && familyMembers.length > 0 && (
                <span className="ml-1.5 text-[11px] font-mono opacity-70 tabular-nums">{familyMembers.length}</span>
              )}
            </button>
          )
        })}
      </nav>

      {/* ========== Personal & Birth Info Tab ========== */}
      {activeTab === 'personal' && (
        <form onSubmit={handleSave} className="oriental-sanctuary-card divide-y divide-gold/15">
          <section className="p-5 sm:p-6 space-y-4">
            <h2 className="text-xs font-serif tracking-widest text-gold uppercase">
              {T(lang, '基本資料', 'Personal Info')}
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className={labelCls}>{T(lang, '姓名', 'Name')}</label>
                <input
                  type="text"
                  className={inputCls}
                  value={form.name}
                  onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
                />
              </div>
              <div>
                <label className={labelCls}>{T(lang, '介面語言', 'Language')}</label>
                <select
                  className={inputCls}
                  value={form.language}
                  onChange={e => setForm(f => ({ ...f, language: e.target.value }))}
                >
                  <option value="zh-TW">繁體中文</option>
                  <option value="en">English</option>
                </select>
              </div>
            </div>
          </section>

          <section className="p-5 sm:p-6 space-y-4">
            <h2 className="text-xs font-serif tracking-widest text-gold uppercase">
              {T(lang, '預設生辰', 'Default Birth Info')}
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className={labelCls}>{T(lang, '曆法', 'Calendar')}</label>
                <div className="grid grid-cols-2 p-1 rounded-xl border border-gold/20 bg-background/60 dark:bg-background/40 gap-1">
                  {[
                    { value: 'solar', label: T(lang, '公曆', 'Solar') },
                    { value: 'lunar', label: T(lang, '農曆', 'Lunar') },
                  ].map(opt => (
                    <button
                      key={opt.value}
                      type="button"
                      className={`py-2 text-xs sm:text-sm font-serif rounded-lg transition-colors cursor-pointer ${
                        form.calendarType === opt.value
                          ? 'bg-[#261a0b] text-[#faf8f0] dark:bg-gold dark:text-[#191205] font-medium'
                          : 'text-foreground/65 hover:text-foreground'
                      }`}
                      onClick={() => setForm(f => ({ ...f, calendarType: opt.value as 'solar' | 'lunar' }))}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label className={labelCls}>{T(lang, '出生日期', 'Birth Date')}</label>
                <input
                  type="date"
                  className={inputCls}
                  value={form.birthDate}
                  onChange={e => setForm(f => ({ ...f, birthDate: e.target.value }))}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className={labelCls}>{T(lang, '時間模式', 'Time Mode')}</label>
                <div className="grid grid-cols-2 p-1 rounded-xl border border-gold/20 bg-background/60 dark:bg-background/40 gap-1">
                  {[
                    { value: 'fuzzy', label: T(lang, '時辰', 'Shichen') },
                    { value: 'precise', label: T(lang, '精確', 'Exact') },
                  ].map(opt => (
                    <button
                      key={opt.value}
                      type="button"
                      className={`py-2 text-xs sm:text-sm font-serif rounded-lg transition-colors cursor-pointer ${
                        form.timeMode === opt.value
                          ? 'bg-[#261a0b] text-[#faf8f0] dark:bg-gold dark:text-[#191205] font-medium'
                          : 'text-foreground/65 hover:text-foreground'
                      }`}
                      onClick={() => setForm(f => ({ ...f, timeMode: opt.value as 'fuzzy' | 'precise' }))}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label className={labelCls}>{T(lang, '出生時辰', 'Birth Time')}</label>
                {form.timeMode === 'precise' ? (
                  <input
                    type="time"
                    className={inputCls}
                    value={form.birthTime}
                    onChange={e => setForm(f => ({ ...f, birthTime: e.target.value }))}
                  />
                ) : (
                  <select
                    className={inputCls}
                    value={form.birthTime}
                    onChange={e => setForm(f => ({ ...f, birthTime: e.target.value }))}
                  >
                    <option value="">{T(lang, '請選擇', 'Select')}</option>
                    {shichen.map(s => (
                      <option key={s.value} value={s.value}>{T(lang, s.zh, s.en)}</option>
                    ))}
                  </select>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className={labelCls}>{T(lang, '出生地', 'Birthplace')}</label>
                <BirthplaceInput
                  value={form.birthPlace}
                  onChange={v => setForm(f => ({ ...f, birthPlace: v }))}
                  className={inputCls}
                  placeholder={T(lang, '搜尋城市...', 'Search city...')}
                />
              </div>
              <div>
                <label className={labelCls}>{T(lang, '性別', 'Gender')}</label>
                <select
                  className={inputCls}
                  value={form.gender}
                  onChange={e => setForm(f => ({ ...f, gender: e.target.value }))}
                >
                  <option value="">{T(lang, '請選擇', 'Select')}</option>
                  <option value="male">{T(lang, '男', 'Male')}</option>
                  <option value="female">{T(lang, '女', 'Female')}</option>
                </select>
              </div>
            </div>

            <div className="pt-2 flex justify-end">
              <button type="submit" disabled={saving} className={primaryBtnCls}>
                {saving ? T(lang, '儲存中...', 'Saving...') : T(lang, '儲存變更', 'Save Changes')}
              </button>
            </div>
          </section>
        </form>
      )}

      {/* ========== Divination Mastery & Growth Tab ========== */}
      {activeTab === 'growth' && <GrowthTab />}

      {/* ========== Family Members Tab ========== */}
      {activeTab === 'family' && (
        <FamilyTab
          members={familyMembers as FamilyMemberData[]}
          onMembersChange={(updated) => setFamilyMembers(updated as typeof familyMembers)}
        />
      )}

      {/* ========== Credits, Orders & Feedback Tab ========== */}
      {activeTab === 'credits' && (
        <div className="oriental-sanctuary-card divide-y divide-gold/15">
          {/* Current Balance Strip */}
          {credits && (
            <section className="p-5 sm:p-6 flex flex-wrap items-center justify-between gap-4">
              <div>
                <div className="text-xs font-serif text-foreground/60">{T(lang, '現存機緣', 'Current Karma')}</div>
                <div className="mt-1 flex items-baseline gap-1.5">
                  <span className="text-3xl font-mono font-semibold text-gold tabular-nums">
                    {credits.credits === 999 ? '∞' : credits.credits}
                  </span>
                  <span className="text-xs font-serif text-foreground/55">{T(lang, '點', 'pts')}</span>
                </div>
              </div>
              <Link href="/subscribe" className={primaryBtnCls}>
                {T(lang, '前往機緣商店', 'Karma Shop')}
              </Link>
            </section>
          )}

          {/* Real Payment Orders */}
          <section className="p-5 sm:p-6 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-xs font-serif tracking-widest text-gold uppercase">
                {T(lang, '結緣訂單', 'Payment Orders')}
              </h2>
              {isPaidUser && userPayments.length > 0 && (
                <span className="text-xs font-mono tabular-nums text-foreground/60">
                  {T(lang, '累計', 'Total')} ${(userPayments.reduce((acc, p) => acc + (p.status === 'completed' ? p.amount : 0), 0) / 100).toFixed(2)} USD
                </span>
              )}
            </div>

            {userPayments.length === 0 ? (
              <p className="text-foreground/55 text-xs py-2">{T(lang, '尚無結緣訂單記錄', 'No payment orders yet')}</p>
            ) : (
              <div className="divide-y divide-gold/15 border-t border-gold/15">
                {userPayments.map(order => (
                  <div key={order.id} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center flex-wrap gap-2 text-xs">
                        <span className="font-mono font-medium text-foreground tabular-nums">
                          ${(order.amount / 100).toFixed(2)} {order.currency.toUpperCase()}
                        </span>
                        <span className="text-foreground/30">·</span>
                        <span className="font-mono text-emerald-700 dark:text-emerald-400 tabular-nums">
                          +{order.credits} {T(lang, '點', 'pts')}
                        </span>
                        <span
                          className={`text-[10px] px-2 py-0.5 rounded-full ${
                            order.status === 'completed'
                              ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400'
                              : 'bg-rose-500/10 text-rose-700 dark:text-rose-400'
                          }`}
                        >
                          {order.status === 'completed' ? T(lang, '已完成', 'Completed') : order.status}
                        </span>
                      </div>
                      <div className="text-foreground/50 text-[11px] font-mono mt-0.5 tabular-nums">
                        {new Date(order.createdAt).toLocaleString(T(lang, 'zh-TW', 'en-US'), {
                          year: 'numeric',
                          month: 'short',
                          day: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </div>
                    </div>
                    {order.packId && (
                      <span className="text-[11px] font-mono text-foreground/55">{order.packId}</span>
                    )}
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Credit Ledger */}
          <section className="p-5 sm:p-6 space-y-3">
            <h2 className="text-xs font-serif tracking-widest text-gold uppercase">
              {T(lang, '機緣明細', 'Karma Ledger')}
            </h2>

            {creditLogs.length === 0 ? (
              <p className="text-foreground/55 text-xs py-2">{T(lang, '暫無記錄', 'No records yet')}</p>
            ) : (
              <>
                <div className="divide-y divide-gold/15 border-t border-gold/15">
                  {creditLogs.map(log => {
                    const actionLabels: Record<string, { zh: string; en: string }> = {
                      deduct: { zh: '消耗', en: 'Used' },
                      deduct_admin: { zh: '使用(管理員)', en: 'Used (Admin)' },
                      grant_daily: { zh: '每日簽到', en: 'Daily Bonus' },
                      grant_admin: { zh: '管理員贈送', en: 'Admin Grant' },
                      grant_system: { zh: '系統贈送', en: 'System Grant' },
                      grant_purchase: { zh: '結緣充值', en: 'Purchase' },
                      grant_share: { zh: '分享獎勵', en: 'Share Bonus' },
                      grant_gift: { zh: '禮品碼兌換', en: 'Gift Code' },
                      grant_compensation: { zh: '系統補償', en: 'Compensation' },
                      refund: { zh: '退還', en: 'Refund' },
                      purchase: { zh: '購買', en: 'Purchased' },
                      gift_redeem: { zh: '兌換禮品碼', en: 'Gift Code' },
                    }
                    const info = actionLabels[log.action] || { zh: log.action, en: log.action }
                    const sourceLabels: Record<string, { zh: string; en: string }> = {
                      chat: { zh: '玄機問答', en: 'Chat' },
                      master: { zh: '玄機大師', en: 'Master' },
                      daily_bonus: { zh: '每日登入', en: 'Daily Login' },
                    }
                    const divTypeLabels: Record<string, { zh: string; en: string }> = {
                      bazi: { zh: '八字', en: 'BaZi' },
                      ziwei: { zh: '紫微', en: 'ZiWei' },
                      qimen: { zh: '奇門', en: 'QiMen' },
                      meihua: { zh: '梅花', en: 'MeiHua' },
                      iching: { zh: '易經', en: 'I Ching' },
                      liuyao: { zh: '六爻', en: 'LiuYao' },
                      fengshui: { zh: '風水', en: 'FengShui' },
                    }
                    let sourceText = log.source
                    if (sourceLabels[log.source]) {
                      sourceText = T(lang, sourceLabels[log.source].zh, sourceLabels[log.source].en)
                    } else if (log.source.startsWith('divination:')) {
                      const dtype = log.source.replace('divination:', '')
                      const dl = divTypeLabels[dtype]
                      sourceText = dl ? T(lang, dl.zh + '排盤', dl.en + ' Reading') : dtype
                    } else if (log.source.startsWith('gift:')) {
                      sourceText = T(lang, '禮品連結', 'Gift Link')
                    } else if (log.source.startsWith('stripe:')) {
                      sourceText = T(lang, '線上結緣', 'Online Purchase')
                    } else if (log.source.startsWith('share:')) {
                      sourceText = T(lang, '分享推薦', 'Referral')
                    } else if (log.source.startsWith('compensation:')) {
                      sourceText = T(lang, '客服補償', 'Compensation')
                    }
                    return (
                      <div key={log.id} className="py-3 flex items-center justify-between gap-3">
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 text-xs sm:text-sm">
                            <span className="font-serif text-foreground/90">{T(lang, info.zh, info.en)}</span>
                            <span className="text-foreground/30">·</span>
                            <span className="text-foreground/60 truncate">{sourceText}</span>
                          </div>
                          <div className="text-foreground/45 text-[11px] mt-0.5 tabular-nums">
                            {new Date(log.createdAt).toLocaleString(T(lang, 'zh-TW', 'en-US'), { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                            {log.note && <span className="ml-2">({log.note})</span>}
                          </div>
                        </div>
                        <div className="text-right shrink-0">
                          <span
                            className={`text-sm font-mono font-semibold tabular-nums ${
                              log.amount > 0 ? 'text-emerald-700 dark:text-emerald-400' : 'text-rose-700 dark:text-rose-400'
                            }`}
                          >
                            {log.amount > 0 ? '+' : ''}{log.amount}
                          </span>
                          <div className="text-foreground/45 text-[11px] tabular-nums">
                            {T(lang, '餘', 'bal')} {log.balance}
                          </div>
                        </div>
                      </div>
                    )
                  })}
                </div>
                {creditLogPages > 1 && (
                  <div className="flex items-center justify-center gap-3 pt-2">
                    <button
                      type="button"
                      disabled={creditLogPage <= 1 || creditLogLoading}
                      onClick={() => {
                        const p = creditLogPage - 1
                        setCreditLogPage(p)
                        setCreditLogLoading(true)
                        fetch(`/api/credits/history?page=${p}`).then(r => r.json()).then(data => {
                          setCreditLogs(data.logs || [])
                          setCreditLogPages(data.pages || 1)
                        }).finally(() => setCreditLogLoading(false))
                      }}
                      className="px-3 py-1 rounded-lg text-xs border border-gold/20 text-foreground/70 hover:border-gold hover:text-gold disabled:opacity-30 cursor-pointer"
                    >
                      ←
                    </button>
                    <span className="text-foreground/55 text-xs font-mono tabular-nums">
                      {creditLogPage} / {creditLogPages}
                    </span>
                    <button
                      type="button"
                      disabled={creditLogPage >= creditLogPages || creditLogLoading}
                      onClick={() => {
                        const p = creditLogPage + 1
                        setCreditLogPage(p)
                        setCreditLogLoading(true)
                        fetch(`/api/credits/history?page=${p}`).then(r => r.json()).then(data => {
                          setCreditLogs(data.logs || [])
                          setCreditLogPages(data.pages || 1)
                        }).finally(() => setCreditLogLoading(false))
                      }}
                      className="px-3 py-1 rounded-lg text-xs border border-gold/20 text-foreground/70 hover:border-gold hover:text-gold disabled:opacity-30 cursor-pointer"
                    >
                      →
                    </button>
                  </div>
                )}
              </>
            )}
          </section>

          {/* Quiet Feedback Section */}
          <section className="p-5 sm:p-6 space-y-4">
            <h2 className="text-xs font-serif tracking-widest text-gold uppercase">
              {T(lang, '意見回饋', 'Feedback')}
            </h2>

            {fbSent ? (
              <div className="py-4 px-4 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center gap-2 text-sm text-emerald-700 dark:text-emerald-400">
                <CheckSealIcon size={16} className="shrink-0" />
                <span>{T(lang, '感謝您的回饋！', 'Thank you for your feedback!')}</span>
              </div>
            ) : (
              <div className="space-y-3.5">
                <div className="flex items-center gap-3">
                  <span className="text-xs font-serif text-foreground/65">{T(lang, '整體評分', 'Rating')}</span>
                  <div className="flex items-center gap-1">
                    {[1, 2, 3, 4, 5].map(n => (
                      <button
                        key={n}
                        type="button"
                        onClick={() => setFbRating(n)}
                        className="p-0.5 transition-transform hover:scale-110 cursor-pointer"
                        aria-label={`${n} / 5`}
                      >
                        <StarIcon filled={n <= fbRating} />
                      </button>
                    ))}
                  </div>
                </div>
                <textarea
                  value={fbText}
                  onChange={e => setFbText(e.target.value)}
                  rows={3}
                  maxLength={2000}
                  placeholder={T(lang, '分享您的使用體驗或建議...', 'Share your experience or suggestions...')}
                  className={`${inputCls} resize-none`}
                />
                <div className="flex justify-end">
                  <button
                    type="button"
                    disabled={!fbText.trim() || fbSending}
                    onClick={async () => {
                      setFbSending(true)
                      try {
                        const res = await fetch('/api/site-feedback', {
                          method: 'POST',
                          headers: { 'Content-Type': 'application/json' },
                          body: JSON.stringify({ rating: fbRating || null, feedback: fbText }),
                        })
                        if (res.ok) {
                          setFbSent(true)
                          toast.success(T(lang, '感謝回饋！', 'Thanks!'))
                          setTimeout(() => { setFbSent(false); setFbRating(0); setFbText('') }, 3000)
                          fetch('/api/site-feedback').then(r => r.json()).then(data => setFbHistory(data.feedbacks || [])).catch(catchAndReport('/api/site-feedback'))
                        }
                      } catch {
                        toast.error(T(lang, '提交失敗', 'Submission failed'))
                      }
                      setFbSending(false)
                    }}
                    className={primaryBtnCls}
                  >
                    {fbSending ? '...' : T(lang, '提交回饋', 'Submit')}
                  </button>
                </div>
              </div>
            )}

            {fbHistory.length > 0 && (
              <div className="pt-3 border-t border-gold/15 space-y-2.5">
                <div className="text-[11px] font-serif text-foreground/50">{T(lang, '過往回饋', 'Past Feedback')}</div>
                {fbHistory.map(fb => (
                  <div key={fb.id} className="py-2 border-t border-gold/10 first:border-t-0">
                    <div className="flex justify-between items-center text-xs mb-1">
                      <span className="text-gold tracking-wider">
                        {fb.rating ? '★'.repeat(fb.rating) + '☆'.repeat(5 - fb.rating) : ''}
                      </span>
                      <span className="text-foreground/45 tabular-nums">{formatDate(fb.createdAt, lang)}</span>
                    </div>
                    <p className="text-foreground/75 text-xs leading-relaxed">{fb.feedback}</p>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}

      {/* ========== Account, Master Memory & Data Tab ========== */}
      {activeTab === 'account' && (
        <div className="oriental-sanctuary-card divide-y divide-gold/15">
          {/* Password Row */}
          <section className="p-5 sm:p-6">
            <h2 className="text-xs font-serif tracking-widest text-gold uppercase mb-4">
              {T(lang, '修改密碼', 'Change Password')}
            </h2>
            <form onSubmit={handleSave} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className={labelCls}>{T(lang, '當前密碼', 'Current Password')}</label>
                  <input
                    type="password"
                    className={inputCls}
                    placeholder={T(lang, '留空不更改', 'Leave blank to keep')}
                    value={form.currentPassword}
                    onChange={e => setForm(f => ({ ...f, currentPassword: e.target.value }))}
                  />
                </div>
                <div>
                  <label className={labelCls}>{T(lang, '新密碼', 'New Password')}</label>
                  <input
                    type="password"
                    className={inputCls}
                    placeholder={T(lang, '至少 8 位字元', 'At least 8 characters')}
                    value={form.newPassword}
                    onChange={e => setForm(f => ({ ...f, newPassword: e.target.value }))}
                  />
                </div>
              </div>
              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={saving || (!form.currentPassword && !form.newPassword)}
                  className={primaryBtnCls}
                >
                  {saving ? T(lang, '儲存中...', 'Saving...') : T(lang, '更新密碼', 'Update Password')}
                </button>
              </div>
            </form>
          </section>

          {/* Consolidated Master Memory Row (toggle + hard delete in one place) */}
          <section className="p-5 sm:p-6 space-y-4">
            <div className="flex items-start sm:items-center justify-between gap-4">
              <div className="min-w-0">
                <div className="flex items-center gap-2.5 flex-wrap">
                  <h2 className="text-sm sm:text-base font-serif text-foreground font-medium">
                    {T(lang, '大師記憶', 'Master Memory')}
                  </h2>
                  <span
                    className={`inline-flex items-center gap-1.5 text-[11px] px-2 py-0.5 rounded-full ${
                      portraitEnabled
                        ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400'
                        : 'bg-rose-500/10 text-rose-700 dark:text-rose-400'
                    }`}
                  >
                    <span className="w-1.5 h-1.5 rounded-full bg-current" />
                    <span>{portraitEnabled ? T(lang, '已啟用', 'Active') : T(lang, '已暫停', 'Paused')}</span>
                  </span>
                </div>
                <p className="text-xs text-foreground/60 mt-1.5 leading-relaxed max-w-xl">
                  {portraitEnabled
                    ? T(
                        lang,
                        '玄機大師會記住您的命盤特質、關注主題與對話偏好，僅用於個人化推演，隨時可暫停或清除。',
                        'Master Xuanji remembers your chart traits, focus topics, and preferences for personalized counsel. Pause or clear anytime.'
                      )
                    : T(
                        lang,
                        '記憶已暫停，玄機大師將以單次獨立對話方式回應，不再讀取或寫入歷史特徵。',
                        'Memory is paused. Master Xuanji operates statelessly per session without reading or storing preferences.'
                      )}
                </p>
              </div>

              <button
                type="button"
                role="switch"
                aria-checked={portraitEnabled}
                aria-label={portraitEnabled ? T(lang, '暫停大師記憶', 'Pause Master memory') : T(lang, '啟用大師記憶', 'Enable Master memory')}
                disabled={portraitToggling}
                onClick={() => { void handleToggleMemory() }}
                className={`relative w-11 h-6 rounded-full border transition-colors shrink-0 cursor-pointer disabled:opacity-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-gold/70 ${
                  portraitEnabled
                    ? 'bg-[#261a0b] border-[#261a0b] dark:bg-gold dark:border-gold'
                    : 'bg-foreground/10 border-gold/25'
                }`}
              >
                <span
                  className={`block w-4 h-4 rounded-full transition-transform ${
                    portraitEnabled
                      ? 'translate-x-[22px] bg-[#faf8f0] dark:bg-[#191205]'
                      : 'translate-x-[3px] bg-foreground/50'
                  }`}
                />
              </button>
            </div>

            <div className="flex items-center justify-between flex-wrap gap-3 pt-1">
              <span className="text-xs text-foreground/50">
                {T(lang, '清除記憶不影響您的占卜歷史與個人檔案。', 'Clearing memory does not affect your reading history or profile.')}
              </span>
              <button
                type="button"
                onClick={() => setShowDeleteMemoryConfirm(true)}
                className={dangerGhostCls}
              >
                {T(lang, '刪除所有記憶', 'Delete All Memory')}
              </button>
            </div>

            {showDeleteMemoryConfirm && (
              <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/25 space-y-3">
                <p className="text-xs sm:text-sm text-rose-700 dark:text-rose-300 flex items-start gap-2">
                  <AlertIcon size={16} className="text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
                  <span>
                    {T(
                      lang,
                      '這將永久刪除大師對您的所有記憶與歷史版本，無法復原。',
                      'This permanently deletes all Master memory and history versions. Cannot be undone.'
                    )}
                  </span>
                </p>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleDeleteMemory}
                    disabled={deleteMemoryLoading}
                    className="px-4 py-1.5 rounded-lg text-xs font-serif font-medium text-white bg-rose-600 hover:bg-rose-700 disabled:opacity-40 cursor-pointer"
                  >
                    {deleteMemoryLoading ? '...' : T(lang, '確認刪除', 'Confirm Delete')}
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowDeleteMemoryConfirm(false)}
                    className="px-3 py-1.5 rounded-lg text-xs font-serif text-foreground/65 hover:text-foreground cursor-pointer"
                  >
                    {T(lang, '取消', 'Cancel')}
                  </button>
                </div>
              </div>
            )}
          </section>

          {/* Data & Account Deletion Row */}
          <section className="p-5 sm:p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="text-sm sm:text-base font-serif text-foreground font-medium">
                  {T(lang, '個人資料與帳號', 'Data & Account')}
                </h2>
                <p className="text-xs text-foreground/60 mt-1 leading-relaxed">
                  {T(
                    lang,
                    '依 GDPR / PIPEDA 隱私規範，您可隨時導出或永久刪除個人資料。',
                    'Under GDPR & PIPEDA, you may export or permanently delete all personal data anytime.'
                  )}
                </p>
              </div>
              <div className="flex flex-wrap gap-2.5 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    window.open('/api/profile/export', '_blank')
                    toast.success(T(lang, '數據導出已開始', 'Data export started'))
                  }}
                  className={outlineBtnCls}
                >
                  {T(lang, '導出數據', 'Export Data')}
                </button>
                <button
                  type="button"
                  onClick={() => setShowDeleteConfirm(true)}
                  className={dangerGhostCls}
                >
                  {T(lang, '刪除帳號', 'Delete Account')}
                </button>
              </div>
            </div>

            {deleteEmailSent && (
              <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/25">
                <p className="text-xs sm:text-sm text-emerald-700 dark:text-emerald-400 flex items-center gap-2">
                  <CheckSealIcon size={16} className="shrink-0" />
                  <span>
                    {T(
                      lang,
                      '確認郵件已發送，請於 24 小時內點擊郵件連結完成帳號刪除。',
                      'Confirmation email sent. Click the link within 24 hours to finish account deletion.'
                    )}
                  </span>
                </p>
              </div>
            )}

            {showDeleteConfirm && (
              <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/25 space-y-3">
                <p className="text-xs sm:text-sm text-rose-700 dark:text-rose-300 flex items-start gap-2">
                  <AlertIcon size={16} className="text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
                  <span>
                    {hasPassword
                      ? T(lang, '我們將發送確認郵件，請輸入當前密碼繼續。', 'We will send a confirmation email. Enter your current password to continue.')
                      : T(lang, '點擊確認後，將向您的註冊郵箱發送帳號刪除確認連結。', 'Click confirm to send an account deletion link to your email.')}
                  </span>
                </p>
                <div className="flex flex-wrap gap-2">
                  {hasPassword && (
                    <input
                      type="password"
                      value={deletePassword}
                      onChange={e => setDeletePassword(e.target.value)}
                      placeholder={T(lang, '請輸入密碼', 'Enter password')}
                      className="flex-1 min-w-[180px] px-3 py-2 rounded-lg text-xs text-foreground bg-background/70 border border-gold/25 focus:outline-none focus:border-gold"
                    />
                  )}
                  <button
                    type="button"
                    onClick={handleDeleteAccount}
                    disabled={(hasPassword && !deletePassword) || deleteLoading}
                    className="px-4 py-2 rounded-lg text-xs font-serif font-medium text-white bg-rose-600 hover:bg-rose-700 disabled:opacity-40 cursor-pointer"
                  >
                    {deleteLoading ? '...' : (hasPassword ? T(lang, '確認', 'Confirm') : T(lang, '發送確認郵件', 'Send Email'))}
                  </button>
                  <button
                    type="button"
                    onClick={() => { setShowDeleteConfirm(false); setDeletePassword('') }}
                    className="px-3 py-2 rounded-lg text-xs font-serif text-foreground/65 hover:text-foreground cursor-pointer"
                  >
                    {T(lang, '取消', 'Cancel')}
                  </button>
                </div>
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  )
}
