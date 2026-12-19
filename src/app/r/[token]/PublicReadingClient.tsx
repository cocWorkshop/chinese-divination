'use client'

import { useEffect, useState } from 'react'
import YinYangIcon from '@/components/YinYangIcon'
import { useParams } from 'next/navigation'
import Link from 'next/link'
import ResultRenderer from '@/components/results/ResultRenderer'
import MysticalLoader from '@/components/MysticalLoader'
import { catchAndReport } from '@/lib/errorReporter'
import { useTheme } from '@/components/ThemeProvider'
import { useLang } from '@/components/LanguageContext'
import { DivinationIcon, SunMoonIcon } from '@/components/DivinationIcons'
import FullPageFlameEffect from '@/components/reading/FullPageFlameEffect'
import { T } from '@/lib/i18n'

const typeLabels: Record<string, { zh: string; en: string }> = {
  bazi: { zh: '八字命理', en: 'BaZi Analysis' },
  ziwei: { zh: '紫微斗數', en: 'Zi Wei Dou Shu' },
  liuyao: { zh: '六爻占卜', en: 'Liu Yao Divination' },
  iching: { zh: '易經占卜', en: 'I Ching Divination' },
  meihua: { zh: '梅花易數', en: 'Mei Hua Numerology' },
  qimen: { zh: '奇門遁甲', en: 'Qi Men Dun Jia' },
  fengshui: { zh: '風水佈局', en: 'Feng Shui Analysis' },
  other: { zh: '梅花易數 / 六壬', en: 'Meihua / Liuren' },
}

const genderLabels: Record<string, { zh: string; en: string }> = {
  male: { zh: '男', en: 'Male' },
  female: { zh: '女', en: 'Female' },
}

const timeLabels: Record<string, string> = {
  zi: '子時 (23-01)', chou: '丑時 (01-03)', yin: '寅時 (03-05)', mao: '卯時 (05-07)',
  chen: '辰時 (07-09)', si: '巳時 (09-11)', wu: '午時 (11-13)', wei: '未時 (13-15)',
  shen: '申時 (15-17)', you: '酉時 (17-19)', xu: '戌時 (19-21)', hai: '亥時 (21-23)',
}

interface ReadingData {
  type: string
  result: string
  language: string
  createdAt: string
  question: string | null
  inputData?: Record<string, unknown>
  subjectName: string | null
  birthInfo: { birthDate?: string; birthTime?: string; gender?: string; calendarType?: string } | null
  targetType: string
  chatMessages?: { role: 'user' | 'assistant'; content: string }[]
  referralCode?: string | null
}

export default function PublicReadingClient({ token: initialToken }: { token?: string }) {
  const params = useParams<{ token?: string }>()
  const token = initialToken || params?.token
  const [data, setData] = useState<ReadingData | null>(null)
  const [loading, setLoading] = useState(true)
  const [notFound, setNotFound] = useState(false)
  const [shareBonus, setShareBonus] = useState<{
    divination: number
    chat: number
    shareBonus?: number
    registerBonus?: number
  } | null>(null)
  const { theme, toggleTheme } = useTheme()
  const { lang: visitorLang } = useLang()

  // Hide navbar, chat widget, and remove top padding for standalone public page
  useEffect(() => {
    const nav = document.querySelector('nav')
    const chat = document.querySelector('.fixed.bottom-6')
    const main = document.querySelector('main')
    const footer = document.querySelector('footer')
    if (nav) nav.style.display = 'none'
    if (chat) (chat as HTMLElement).style.display = 'none'
    if (main) main.style.paddingTop = '0'
    if (footer) footer.style.display = 'none'
    return () => {
      if (nav) nav.style.display = ''
      if (chat) (chat as HTMLElement).style.display = ''
      if (main) main.style.paddingTop = ''
      if (footer) footer.style.display = ''
    }
  }, [])

  useEffect(() => {
    if (!token) {
      setNotFound(true)
      setLoading(false)
      return
    }

    fetch(`/api/public/reading/${token}`)
      .then((r) => {
        if (!r.ok) {
          setNotFound(true)
          setLoading(false)
          return null
        }
        return r.json()
      })
      .then((d) => {
        if (d) {
          setData(d)
          setLoading(false)
        }
      })
      .catch((err) => {
        catchAndReport('/api/public/reading')(err)
        setNotFound(true)
        setLoading(false)
      })
    fetch('/api/share/bonus')
      .then((r) => r.json())
      .then(setShareBonus)
      .catch(catchAndReport('/api/share/bonus'))
  }, [token])

  if (loading) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <MysticalLoader lang={visitorLang} variant="page" />
      </div>
    )
  }

  if (notFound || !data) {
    return (
      <div className="flex-1 flex flex-col py-6 sm:py-8 px-3 sm:px-4">
        <div className="max-w-3xl mx-auto w-full flex-1 flex flex-col">
          {/* Top Control Bar */}
          <div className="flex items-center justify-between py-2 px-1 mb-6">
            <Link href="/" className="flex items-center gap-2 text-gold hover:opacity-80 transition-opacity">
              <YinYangIcon size={22} />
              <span className="font-serif font-medium text-base tracking-wider">{T(visitorLang, '中華占卜', 'Chinese Divination')}</span>
            </Link>
            <button
              onClick={toggleTheme}
              className="p-1.5 px-2.5 rounded-lg border border-gold/25 bg-gold/5 text-gold hover:bg-gold/15 transition-colors flex items-center gap-1.5 text-xs font-serif cursor-pointer"
              title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            >
              <SunMoonIcon size={14} isDark={theme === 'dark'} />
              <span>{theme === 'dark' ? T(visitorLang, '素箋', 'Light') : T(visitorLang, '玄墨', 'Dark')}</span>
            </button>
          </div>

          {/* Unavailable / Not Found Sanctuary Card */}
          <div className="flex-1 flex items-center justify-center py-6">
            <div className="oriental-sanctuary-card rounded-2xl p-6 sm:p-10 text-center max-w-lg w-full border border-gold/25 space-y-5">
              <div className="mx-auto w-14 h-14 rounded-full border border-gold/30 bg-gold/10 flex items-center justify-center text-gold">
                <DivinationIcon type="other" size={24} />
              </div>

              <div className="space-y-2">
                <div className="text-[10.5px] uppercase tracking-[0.2em] text-gold/75 font-serif">
                  {T(visitorLang, '連結無效 · 內容不存在', 'Link Unavailable')}
                </div>
                <h1 className="text-xl sm:text-2xl font-serif text-gold font-medium">
                  {T(visitorLang, '找不到此推演分享', 'Shared Reading Not Found')}
                </h1>
                <p className="text-[var(--text-secondary)] text-sm leading-relaxed">
                  {T(
                    visitorLang,
                    '此分享連結無效或原推演記錄已被移除，目前無法查閱內容。',
                    'This shared reading link is invalid or the original reading has been removed.',
                  )}
                </p>
              </div>

              <div className="pt-4 border-t border-gold/15 space-y-3">
                <p className="text-xs text-[var(--text-muted)] font-serif">
                  {T(
                    visitorLang,
                    '想親自推演自己的八字命盤、紫微或易經卦象嗎？',
                    'Want to cast your own BaZi, Zi Wei, or I Ching reading?',
                  )}
                </p>
                <div className="flex flex-wrap items-center justify-center gap-3">
                  <Link
                    href="/divination"
                    className="px-5 py-2.5 rounded-xl text-xs sm:text-sm font-serif font-medium bg-[#261a0b] text-[#faf8f0] dark:bg-gold dark:text-[#191205] hover:opacity-90 transition-opacity"
                  >
                    {T(visitorLang, '前往中華占卜免費測算 →', 'Try Chinese Divination Free →')}
                  </Link>
                  <Link
                    href="/"
                    className="px-5 py-2.5 rounded-xl text-xs sm:text-sm font-serif border border-gold/25 text-[var(--text-primary)] hover:border-gold hover:text-gold hover:bg-gold/5 transition-colors"
                  >
                    {T(visitorLang, '返回首頁', 'Home')}
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    )
  }

  const lang = data.language === 'en' ? 'en' : 'zh-TW'
  const typeLabel = typeLabels[data.type]
  const resultString = data.result

  // Closed-loop referral linkage: attach reading owner's active ShareLink code
  const registerHref = data.referralCode ? `/register?ref=${data.referralCode}` : '/register'
  const regBonus = shareBonus?.registerBonus ?? 6
  const refBonus = data.referralCode ? (shareBonus?.shareBonus ?? 3) : 0
  const totalBonus = regBonus + refBonus

  return (
    <div className="flex-1 py-6 sm:py-8 px-3 sm:px-4">
      <div className="max-w-3xl mx-auto">
        {/* Top Control Bar */}
        <div className="flex items-center justify-between py-2 px-1 mb-5 border-b border-gold/15 pb-3">
          <Link href="/" className="flex items-center gap-2 text-gold hover:opacity-80 transition-opacity">
            <YinYangIcon size={22} />
            <span className="font-serif font-medium text-base tracking-wider">{T(lang, '中華占卜', 'Chinese Divination')}</span>
          </Link>
          <div className="flex items-center gap-2">
            <button
              onClick={toggleTheme}
              className="p-1.5 px-2.5 rounded-lg border border-gold/25 bg-gold/5 text-gold hover:bg-gold/15 transition-colors flex items-center gap-1.5 text-xs font-serif cursor-pointer"
              title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            >
              <SunMoonIcon size={14} isDark={theme === 'dark'} />
              <span>{theme === 'dark' ? T(lang, '素箋', 'Light') : T(lang, '玄墨', 'Dark')}</span>
            </button>
            <Link
              href={registerHref}
              className="px-3.5 py-1.5 text-xs rounded-lg font-serif font-medium bg-[#261a0b] text-[#faf8f0] dark:bg-gold dark:text-[#191205] hover:opacity-90 transition-opacity"
            >
              {T(lang, '免費體驗', 'Try Free')}
            </Link>
          </div>
        </div>

        {/* Frameless Modern Sanctuary Header */}
        <header className="mb-6 space-y-2 pb-5 border-b border-gold/15">
          <div className="flex items-center gap-2 text-xs text-gold font-serif">
            <DivinationIcon type={data.type} size={18} />
            <span>{typeLabel ? T(lang, typeLabel.zh, typeLabel.en) : data.type}</span>
            <span className="text-[var(--text-muted)]">·</span>
            <span className="text-[var(--text-muted)]">
              {new Date(data.createdAt).toLocaleDateString(T(lang, 'zh-TW', 'en-US'))}
            </span>
          </div>

          <h1 className="text-2xl sm:text-3xl font-serif font-medium text-[var(--text-primary)] tracking-wide leading-snug">
            {data.question || (typeLabel ? T(lang, typeLabel.zh, typeLabel.en) : data.type)}
          </h1>

          {data.birthInfo && (data.type === 'bazi' || data.type === 'ziwei' || data.type === 'qimen' || data.type === 'other') && (
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[var(--text-muted)] font-serif pt-0.5">
              {data.birthInfo.birthDate && (
                <span>
                  {data.birthInfo.birthDate}
                  {data.birthInfo.calendarType === 'lunar' ? T(lang, '（農曆）', ' (Lunar)') : ''}
                </span>
              )}
              {data.birthInfo.birthTime && (
                <span>{timeLabels[data.birthInfo.birthTime] || data.birthInfo.birthTime}</span>
              )}
              {data.birthInfo.gender && (
                <span>{T(lang, genderLabels[data.birthInfo.gender]?.zh, genderLabels[data.birthInfo.gender]?.en)}</span>
              )}
            </div>
          )}
        </header>

        {/* Reading Result */}
        <div className="relative mb-8">
          <FullPageFlameEffect lang={lang} />
          <ResultRenderer type={data.type} result={resultString} isShared chatMessages={data.chatMessages} />
        </div>

        {/* Closed-Loop Referral Conversion Sanctuary Card */}
        <div className="oriental-sanctuary-card divide-y divide-gold/15 text-center">
          <div className="p-6 sm:p-7 space-y-3">
            <div className="text-[11px] text-gold font-serif tracking-[0.16em]">
              {data.referralCode
                ? T(lang, '玄 機 · 友 人 推 薦', 'X U A N J I  ·  F R I E N D  R E F E R R A L')
                : T(lang, '玄 機 · 東 方 命 理', 'X U A N J I  ·  O R A C L E')}
            </div>

            <h2 className="text-lg sm:text-xl font-serif font-medium text-[var(--text-primary)]">
              {T(lang, '想親自推演您的命盤與流年嗎？', 'Want to cast your own personal chart?')}
            </h2>

            <div className="inline-flex items-baseline gap-2 px-4 py-2 rounded-xl bg-gold/10 border border-gold/25">
              <span className="text-2xl font-serif font-semibold text-gold">+{totalBonus}</span>
              <span className="text-xs text-[var(--text-secondary)] font-serif">
                {data.referralCode
                  ? T(
                      lang,
                      `點永久機緣（註冊禮 ${regBonus} ＋ 好友加贈 ${refBonus}）`,
                      `Permanent Karma (${regBonus} welcome + ${refBonus} referral)`,
                    )
                  : T(lang, '點新友免費註冊機緣', 'Free Welcome Karma upon signup')}
              </span>
            </div>

            <div className="flex flex-wrap justify-center gap-3 pt-2">
              <Link
                href={registerHref}
                className="px-6 py-2.5 rounded-xl text-sm font-serif font-medium bg-[#261a0b] text-[#faf8f0] dark:bg-gold dark:text-[#191205] hover:opacity-90 transition-opacity"
              >
                {data.referralCode
                  ? T(lang, `免費註冊領 ${totalBonus} 點機緣`, `Register for +${totalBonus} Karma`)
                  : T(lang, '免費註冊', 'Register Free')}
              </Link>
              <Link
                href="/divination"
                className="px-5 py-2.5 rounded-xl text-sm font-serif border border-gold/25 text-[var(--text-primary)] hover:border-gold hover:text-gold hover:bg-gold/5 transition-colors"
              >
                {T(lang, '先看看占卜項目', 'Explore Readings')}
              </Link>
            </div>
          </div>
        </div>

        {/* Footer branding */}
        <div className="text-center mt-6 text-[var(--text-muted)] text-xs font-serif">
          <Link href="/" className="hover:text-gold transition-colors">
            {T(lang, '中華占卜 · Chinese Divination — 古法智慧，現代傳承', 'Chinese Divination — Ancient Wisdom, Modern Heritage')}
          </Link>
        </div>
      </div>
    </div>
  )
}
