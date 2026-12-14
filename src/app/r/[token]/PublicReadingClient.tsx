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
  iching: { zh: '易經占卜', en: 'I Ching Divination' },
  ziwei: { zh: '紫微斗數', en: 'Zi Wei Dou Shu' },
  qimen: { zh: '奇門遁甲', en: 'Qi Men Dun Jia' },
  fengshui: { zh: '風水分析', en: 'Feng Shui Analysis' },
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
  inputData: Record<string, unknown>
  subjectName: string | null
  birthInfo: { birthDate?: string; birthTime?: string; gender?: string; calendarType?: string } | null
  targetType: string
  chatMessages?: { role: 'user' | 'assistant'; content: string }[]
}

export default function PublicReadingClient({ token: initialToken }: { token?: string }) {
  const params = useParams<{ token?: string }>()
  const token = initialToken || params?.token
  const [data, setData] = useState<ReadingData | null>(null)
  const [loading, setLoading] = useState(true)
  const [notFound, setNotFound] = useState(false)
  const [shareBonus, setShareBonus] = useState<{divination: number, chat: number, shareBonus?: number, registerBonus?: number} | null>(null)
  const { theme, toggleTheme } = useTheme()
  const { lang: visitorLang } = useLang()

  // Hide navbar, chat widget, and remove top padding for public page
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
      .then(r => {
        if (!r.ok) { setNotFound(true); setLoading(false); return null }
        return r.json()
      })
      .then(d => {
        if (d) { setData(d); setLoading(false) }
      })
      .catch((err) => { catchAndReport('/api/claim')(err); setNotFound(true); setLoading(false) })
    fetch('/api/share/bonus').then(r => r.json()).then(setShareBonus).catch(catchAndReport('/api/share/bonus'))
  }, [token])

  if (loading) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <MysticalLoader lang="zh-TW" variant="page" />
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
              <span className="font-serif font-bold text-base tracking-wider">玄機 · Xuanji</span>
            </Link>
            <button
              onClick={toggleTheme}
              className="p-1.5 px-2.5 rounded-lg border border-gold/30 bg-gold/10 text-gold hover:bg-gold/20 transition-colors flex items-center gap-1.5 text-xs font-medium"
              title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            >
              <SunMoonIcon size={14} isDark={theme === 'dark'} />
              <span>{theme === 'dark' ? T(visitorLang, '明亮', 'Light') : T(visitorLang, '幽暗', 'Dark')}</span>
            </button>
          </div>

          {/* Unavailable / Not Found Sanctuary Card */}
          <div className="flex-1 flex items-center justify-center py-6">
            <div className="oriental-sanctuary-card rounded-2xl p-6 sm:p-10 text-center max-w-lg w-full border border-gold/25 space-y-5">
              {/* Double-ring Seal Emblem */}
              <div className="mx-auto w-16 h-16 rounded-full border border-gold/30 bg-gold/10 flex items-center justify-center shadow-sm">
                <div className="w-12 h-12 rounded-full border border-gold/40 bg-gold/10 flex items-center justify-center text-gold">
                  <DivinationIcon type="other" size={24} />
                </div>
              </div>

              <div className="space-y-2">
                <div className="text-[10px] uppercase tracking-[0.2em] text-gold/75 font-serif">
                  {T(visitorLang, '連結無效 · 內容不存在', 'Link Unavailable')}
                </div>
                <h1 className="text-xl sm:text-2xl font-serif text-gold font-semibold">
                  {T(visitorLang, '找不到此推演分享', 'Shared Reading Not Found')}
                </h1>
                <p className="text-[var(--text-secondary)] text-sm leading-relaxed">
                  {T(
                    visitorLang,
                    '此分享連結無效或原推演記錄已被移除，目前無法查閱內容。',
                    'This shared reading link is invalid or the original reading has been removed.'
                  )}
                </p>
              </div>

              <div className="pt-4 border-t border-gold/15 space-y-3">
                <p className="text-xs text-[var(--text-muted)] font-serif">
                  {T(visitorLang, '想親自推演自己的八字命盤、紫微或易經卦象嗎？', 'Want to cast your own BaZi, Zi Wei, or I Ching reading?')}
                </p>
                <div className="flex flex-wrap items-center justify-center gap-3">
                  <Link
                    href="/divination"
                    className="px-5 py-2.5 rounded-xl text-xs sm:text-sm font-serif font-semibold bg-gradient-to-r from-[#e5bf69] via-[#f0d38c] to-[#d4a853] dark:from-[#d4a853] dark:via-[#e5be6a] dark:to-[#c99738] text-[#241807] border border-[#c89b3c]/50 dark:border-[#f3d794]/50 shadow-sm hover:brightness-105 transition-all"
                  >
                    {T(visitorLang, '前往玄機免費測算 →', 'Try Xuanji Free →')}
                  </Link>
                  <Link
                    href="/"
                    className="px-5 py-2.5 rounded-xl text-xs sm:text-sm font-serif border border-gold/30 bg-gold/10 hover:bg-gold/20 text-gold transition-colors"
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

  // ResultRenderer expects the raw string and parses internally
  const resultString = data.result

  return (
    <div className="flex-1 py-6 sm:py-8 px-3 sm:px-4">
      <div className="max-w-3xl mx-auto">
        {/* Top Control Bar (Issue #146 Theme Switching) */}
        <div className="flex items-center justify-between py-2 px-1 mb-4">
          <Link href="/" className="flex items-center gap-2 text-gold hover:opacity-80 transition-opacity">
            <YinYangIcon size={22} />
            <span className="font-serif font-bold text-base tracking-wider">玄機 · Xuanji</span>
          </Link>
          <div className="flex items-center gap-2">
            <button
              onClick={toggleTheme}
              className="p-1.5 px-2.5 rounded-lg border border-gold/30 bg-gold/10 text-gold hover:bg-gold/20 transition-colors flex items-center gap-1.5 text-xs font-medium"
              title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            >
              <SunMoonIcon size={14} isDark={theme === 'dark'} />
              <span>{theme === 'dark' ? (T(lang, '明亮', 'Light')) : (T(lang, '幽暗', 'Dark'))}</span>
            </button>
            <Link
              href="/divination"
              className="px-3 py-1.5 text-xs rounded-lg bg-gold text-navy-950 font-medium hover:bg-gold-light transition-colors"
            >
              {T(lang, '免費體驗', 'Try Free')}
            </Link>
          </div>
        </div>

        {/* Header */}
        <div className="oriental-sanctuary-card rounded-2xl p-4 sm:p-6 mb-4 sm:mb-6 text-center relative overflow-hidden">
          <div className="mb-2"><DivinationIcon type={data.type} size={36} /></div>
          <h1 className="text-2xl font-serif text-gold mb-1">
            {typeLabel ? T(lang, typeLabel.zh, typeLabel.en) : data.type}
          </h1>
          {data.question && (
            <p className="text-[var(--text-secondary)] text-sm mt-2">{data.question}</p>
          )}
          <div className="flex flex-wrap justify-center gap-4 mt-3 text-xs text-[var(--text-muted)] font-serif">
            <span>{T(lang, '推演時間：', 'Date: ')}{new Date(data.createdAt).toLocaleDateString(T(lang, 'zh-TW', 'en-US'))}</span>
            {data.subjectName && <span>{T(lang, '命主：', 'Querent: ')}{data.subjectName}</span>}
          </div>
          {data.birthInfo && (data.type === 'bazi' || data.type === 'ziwei' || data.type === 'qimen' || data.type === 'other') && (
            <div className="flex flex-wrap justify-center gap-4 mt-2 text-xs text-[var(--text-secondary)] border-t border-gold/10 pt-2">
              {data.birthInfo.birthDate && (
                <span>{T(lang, '生辰：', 'Birth: ')}{data.birthInfo.birthDate}{data.birthInfo.calendarType === 'lunar' ? ' (農曆)' : ''}</span>
              )}
              {data.birthInfo.birthTime && (
                <span>{T(lang, '時辰：', 'Hour: ')}{timeLabels[data.birthInfo.birthTime] || data.birthInfo.birthTime}</span>
              )}
              {data.birthInfo.gender && (
                <span>{T(lang, '乾坤：', 'Gender: ')}{T(lang, genderLabels[data.birthInfo.gender]?.zh, genderLabels[data.birthInfo.gender]?.en)}</span>
              )}
            </div>
          )}
        </div>

        {/* Result */}
        <div className="oriental-sanctuary-card relative rounded-2xl p-4 sm:p-8 mb-6">
          <FullPageFlameEffect lang={lang} />
          <ResultRenderer type={data.type} result={resultString} isShared chatMessages={data.chatMessages} />
        </div>

        {/* CTA */}
        <div className="oriental-sanctuary-card rounded-2xl p-4 sm:p-6 text-center">
          <p className="text-[var(--text-secondary)] text-sm mb-2">
            {T(
              lang,
              '想知道自己的命運？來玄機免費體驗！',
              'Want your own divination? Try Xuanji for free!'
            )}
          </p>
          {shareBonus && (
            <p className="text-xs mb-4" style={{ color: 'var(--gold)' }}>
              {T(
                lang,
                `新用戶註冊即獲得 ${shareBonus.registerBonus || 6} 點機緣！`,
                `Register now and get ${shareBonus.registerBonus || 6} Karma for free!`
              )}
            </p>
          )}
          <div className="flex justify-center gap-3">
            <Link
              href="/register"
              className="px-6 py-2.5 bg-gold text-navy-950 rounded-xl font-semibold hover:bg-gold-light transition-colors"
            >
              {T(lang, '免費註冊', 'Register Free')}
            </Link>
            <Link
              href="/divination"
              className="px-6 py-2.5 border border-gold/30 text-gold rounded-xl hover:bg-gold/10 transition-colors"
            >
              {T(lang, '立即體驗', 'Try Now')}
            </Link>
          </div>
        </div>

        {/* Footer branding */}
        <div className="text-center mt-6 text-[var(--text-muted)] text-xs">
          <Link href="/" className="hover:text-gold/50 transition-colors">
            玄機 · Xuanji — 古法智慧，現代傳承
          </Link>
        </div>
      </div>
    </div>
  )
}
