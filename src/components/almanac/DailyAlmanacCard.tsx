'use client'

import { useState, useEffect, useMemo } from 'react'
import { useSession } from 'next-auth/react'
import Link from 'next/link'
import { SunMoonIcon, CheckSealIcon, CloseIcon } from '@/components/DivinationIcons'
import { getDailyAlmanac } from '@/lib/dailyAlmanac'
import type { PersonalDailyAlmanac } from '@/lib/personalDailyAlmanac'
import { T } from '@/lib/i18n'

export interface DailyAlmanacCardProps {
  lang: string
  /** Visual variant: 'card' (homepage panel) or 'header' (frameless airy typographic header on /divination). */
  variant?: 'card' | 'header'
  /** Slightly tighter padding for compact hub pages. */
  compact?: boolean
  /** Stack columns when horizontal space is narrowed (e.g. desktop split-screen Master dock open). */
  stacked?: boolean
  className?: string
}

/**
 * Unified Daily Almanac & Hexagram display shared between `/` (card variant) and
 * `/divination` (frameless typographic header variant).
 *
 * - 100% deterministic `tyme4ts` calendar + 64-hexagram Meihua date hexagram.
 * - Authenticated users with a saved birth profile seamlessly see their
 *   personalized Ziping daily flow (我的流日) — never duplicating conflicting
 *   public/personal Yi-Ji lists simultaneously.
 */
export default function DailyAlmanacCard({
  lang,
  variant = 'card',
  compact = false,
  stacked = false,
  className = '',
}: DailyAlmanacCardProps) {
  const { data: session } = useSession()
  const almanac = useMemo(() => getDailyAlmanac(), [])
  const [personalAlmanac, setPersonalAlmanac] = useState<PersonalDailyAlmanac | null>(null)
  const [needsBirthProfile, setNeedsBirthProfile] = useState(false)

  useEffect(() => {
    if (!session?.user) {
      setPersonalAlmanac(null)
      setNeedsBirthProfile(false)
      return
    }
    const controller = new AbortController()
    const tz = new Date().getTimezoneOffset()

    fetch(`/api/almanac/personal?tzOffsetMin=${tz}`, { signal: controller.signal })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!data) return
        if (data.hasProfile && data.personal) {
          setPersonalAlmanac(data.personal as PersonalDailyAlmanac)
          setNeedsBirthProfile(false)
        } else {
          setPersonalAlmanac(null)
          setNeedsBirthProfile(true)
        }
      })
      .catch(() => {})

    return () => controller.abort()
  }, [session])

  if (variant === 'header') {
    const layoutClass = stacked
      ? 'flex flex-col xl:flex-row xl:items-end justify-between gap-5'
      : 'flex flex-col md:flex-row md:items-end justify-between gap-5'
    const rightAlignClass = stacked ? 'xl:text-right' : 'md:text-right'

    return (
      <div className={`w-full pb-7 border-b border-gold/15 ${className}`}>
        <div className={layoutClass}>
          {/* Left: Pure typographic calendar, pillars & daily hexagram */}
          <div className="space-y-1.5 min-w-0">
            <div className="text-xs tracking-widest text-foreground/45 font-serif">
              <span>{almanac.solarDate}</span>
              <span className="mx-2">·</span>
              <span>農曆{almanac.lunarDate}</span>
              {almanac.solarTerm && (
                <>
                  <span className="mx-2">·</span>
                  <span>{almanac.solarTerm}</span>
                </>
              )}
            </div>

            <div className="text-2xl sm:text-[26px] font-serif font-normal tracking-wider text-foreground">
              {almanac.ganZhi}
            </div>

            <div className="text-xs pt-0.5 flex items-center flex-wrap gap-x-2.5 gap-y-1 text-foreground/60 font-serif">
              <span>
                {T(lang, '值日', 'Day')} {almanac.dominantElement} · {almanac.nayin} · {almanac.duty}日
              </span>
              <span className="text-gold/25">|</span>
              <Link
                href="/divination/iching"
                className="inline-flex items-center gap-1.5 text-gold hover:underline underline-offset-4 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-gold/70 rounded"
              >
                <span>
                  {almanac.dailyHexagram.symbol} {almanac.dailyHexagram.name} · {almanac.dailyHexagram.summary}
                </span>
                <span className="text-[11px] opacity-85">
                  {T(lang, '易經起卦 →', 'I Ching Oracle →')}
                </span>
              </Link>
            </div>
          </div>

          {/* Right: Quiet typographic personal flow OR public almanac (zero heavy pills) */}
          <div className={`${rightAlignClass} space-y-1.5 shrink-0 font-serif`}>
            {personalAlmanac ? (
              <>
                <div className="text-xs tracking-wide text-gold">
                  {T(
                    lang,
                    `我的流日 · ${personalAlmanac.tenGod}（${personalAlmanac.moodLabelZh}）${personalAlmanac.relationLabelZh ? ` · ${personalAlmanac.relationLabelZh}` : ''}`,
                    `My Daily Flow · ${personalAlmanac.tenGodEn} (${personalAlmanac.moodLabelEn})${personalAlmanac.relationLabelEn ? ` · ${personalAlmanac.relationLabelEn}` : ''}`,
                  )}
                </div>
                <div className="text-xs text-emerald-700 dark:text-emerald-400/90">
                  <span className="mr-2 font-medium">{T(lang, '喜', 'Favorable')}</span>
                  <span>{T(lang, personalAlmanac.xiZh, personalAlmanac.xiEn).slice(0, 2).join(' · ')}</span>
                </div>
                <div className="text-xs text-rose-700 dark:text-rose-400/90">
                  <span className="mr-2 font-medium">{T(lang, '忌', 'Avoid')}</span>
                  <span>{T(lang, personalAlmanac.jiZh, personalAlmanac.jiEn).slice(0, 2).join(' · ')}</span>
                </div>
              </>
            ) : (
              <>
                <div className="text-xs text-emerald-700 dark:text-emerald-400/90">
                  <span className="mr-2 font-medium">{T(lang, '宜', 'Yi')}</span>
                  <span>{almanac.yi.slice(0, 3).join(' · ')}</span>
                </div>
                <div className="text-xs text-rose-700 dark:text-rose-400/90">
                  <span className="mr-2 font-medium">{T(lang, '忌', 'Ji')}</span>
                  <span>{almanac.ji.slice(0, 3).join(' · ')}</span>
                </div>
                {needsBirthProfile && (
                  <Link
                    href="/profile"
                    className="inline-block text-[11px] text-gold hover:underline underline-offset-4 pt-0.5"
                  >
                    {T(lang, '補充生辰看個人流日 →', 'Add birth info for daily flow →')}
                  </Link>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    )
  }

  const padClass = compact ? 'p-4 sm:p-5' : 'p-5 sm:p-6'
  const gridClass = stacked
    ? 'grid grid-cols-1 xl:grid-cols-12 gap-4 items-stretch'
    : `grid grid-cols-1 md:grid-cols-12 ${compact ? 'gap-4' : 'gap-5'} items-stretch`
  const leftDividerClass = stacked
    ? 'xl:col-span-4 border-b xl:border-b-0 xl:border-r border-gold/15 pb-3.5 xl:pb-0 xl:pr-4'
    : 'md:col-span-4 border-b md:border-b-0 md:border-r border-gold/15 pb-4 md:pb-0 md:pr-5'
  const centerDividerClass = stacked
    ? 'xl:col-span-5 border-b xl:border-b-0 xl:border-r border-gold/15 pb-3.5 xl:pb-0 xl:pr-4'
    : 'md:col-span-5 border-b md:border-b-0 md:border-r border-gold/15 pb-4 md:pb-0 md:pr-5'
  const rightColClass = stacked ? 'xl:col-span-3' : 'md:col-span-3'

  return (
    <div className={`w-full oriental-sanctuary-card ${padClass} relative overflow-hidden ${className}`}>
      <div className={gridClass}>
        {/* Left: Date, Lunar & Real Five Elements / NaYin / Duty */}
        <div className={`${leftDividerClass} flex flex-col justify-center space-y-2`}>
          <div className="flex items-center gap-2">
            <span className="text-gold font-serif text-xs font-bold px-2 py-0.5 rounded bg-gold/10 border border-gold/20">
              {T(lang, '今日黃曆', 'Daily Almanac')}
            </span>
            <span className="text-xs text-foreground/60 font-mono">{almanac.solarDate}</span>
          </div>
          <div className="text-lg sm:text-xl font-serif text-gold font-medium">
            {almanac.ganZhi}
          </div>
          <div className="text-xs text-foreground/60 flex items-center gap-1.5 font-serif">
            <SunMoonIcon size={13} className="text-gold/80" />
            <span>農曆 {almanac.lunarDate}</span>
            {almanac.solarTerm && (
              <span className="px-1.5 py-0.5 rounded bg-foreground/10 text-gold text-[10px]">
                {almanac.solarTerm}
              </span>
            )}
          </div>
          <div className="flex items-center flex-wrap gap-1.5 pt-0.5 font-serif text-xs">
            <span className="text-foreground/55">{T(lang, '值日', 'Day')}:</span>
            <span className="font-bold text-amber-800 dark:text-amber-200 px-2 py-0.5 rounded bg-foreground/5 border border-line/10">
              {almanac.dominantElement}
            </span>
            <span className="text-foreground/75 px-2 py-0.5 rounded bg-foreground/5 border border-line/10">
              {almanac.nayin}
            </span>
            <span className="text-gold/90 px-2 py-0.5 rounded bg-gold/10 border border-gold/20">
              {almanac.duty}日
            </span>
          </div>
        </div>

        {/* Center: Real Daily Meihua Hexagram + CTA */}
        <div className={`${centerDividerClass} flex flex-col justify-between gap-3`}>
          <div className="space-y-2">
            <div className="text-xs text-gold/80 font-serif flex items-center gap-1.5">
              <span>☰</span>
              <span>{T(lang, '今日天機卦', "Today's Oracle Hexagram")}</span>
            </div>
            <div className="flex items-start gap-3">
              <span className="text-4xl text-gold font-serif leading-none select-none mt-0.5">
                {almanac.dailyHexagram.symbol}
              </span>
              <div className="min-w-0">
                <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5 font-serif">
                  <h3 className="text-base font-bold text-foreground">
                    {almanac.dailyHexagram.name}
                  </h3>
                  <span className="text-xs text-gold/90">
                    · {almanac.dailyHexagram.summary}
                  </span>
                </div>
                <p className="text-xs text-foreground/65 leading-relaxed font-serif line-clamp-2 mt-1">
                  {almanac.dailyHexagram.image}
                </p>
              </div>
            </div>
          </div>

          <Link
            href="/divination/iching"
            className="block w-full py-2 rounded-xl bg-gold/15 hover:bg-gradient-to-r hover:from-[#e5bf69] hover:via-[#f0d38c] hover:to-[#d4a853] border border-gold/30 hover:border-[#c89b3c]/60 text-gold hover:text-[#241807] text-xs text-center font-serif font-medium transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-gold/70"
          >
            {T(lang, '易經起卦 →', 'I Ching Oracle →')}
          </Link>
        </div>

        {/* Right: Personal Daily Alignment (authenticated w/ birth profile) OR Public Almanac Yi & Ji */}
        <div className={`${rightColClass} flex flex-col justify-center space-y-2.5`}>
          {personalAlmanac ? (
            <>
              <div className="space-y-0.5">
                <div className="flex items-center justify-between gap-1.5 font-serif">
                  <span className="text-xs font-semibold text-gold">
                    {T(lang, '我的流日', 'My Daily Flow')}
                  </span>
                  {personalAlmanac.relationLabelZh && (
                    <span className="px-1.5 py-0.5 rounded text-[10px] bg-gold/10 border border-gold/25 text-gold">
                      {T(
                        lang,
                        personalAlmanac.relationLabelZh,
                        personalAlmanac.relationLabelEn || personalAlmanac.relationLabelZh,
                      )}
                    </span>
                  )}
                </div>
                <div className="text-[11px] text-foreground/60 font-serif">
                  {T(
                    lang,
                    `本命${personalAlmanac.dayMaster} × ${personalAlmanac.todayGanZhi} · ${personalAlmanac.tenGod}（${personalAlmanac.moodLabelZh}）`,
                    `${personalAlmanac.dayMaster} × ${personalAlmanac.todayGanZhi} · ${personalAlmanac.tenGodEn} (${personalAlmanac.moodLabelEn})`,
                  )}
                </div>
              </div>

              <div>
                <div className="text-[11px] text-emerald-700 dark:text-emerald-400 font-bold mb-1 flex items-center gap-1 font-serif">
                  <CheckSealIcon size={12} color="#2d8a6e" />
                  <span>{T(lang, '喜', 'Favorable')}</span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {T(lang, personalAlmanac.xiZh, personalAlmanac.xiEn).map((item, i) => (
                    <span
                      key={i}
                      className="px-2 py-0.5 rounded text-[11px] bg-emerald-500/10 border border-emerald-500/25 text-emerald-800 dark:text-emerald-300 font-serif"
                    >
                      {item}
                    </span>
                  ))}
                </div>
              </div>

              <div>
                <div className="text-[11px] text-rose-700 dark:text-rose-400 font-bold mb-1 flex items-center gap-1 font-serif">
                  <CloseIcon size={12} color="#c0392b" />
                  <span>{T(lang, '忌', 'Avoid')}</span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {T(lang, personalAlmanac.jiZh, personalAlmanac.jiEn).map((item, i) => (
                    <span
                      key={i}
                      className="px-2 py-0.5 rounded text-[11px] bg-rose-500/10 border border-rose-500/25 text-rose-800 dark:text-rose-300 font-serif"
                    >
                      {item}
                    </span>
                  ))}
                </div>
              </div>
            </>
          ) : (
            <>
              <div>
                <div className="text-[11px] text-emerald-700 dark:text-emerald-400 font-bold mb-1.5 flex items-center gap-1 font-serif">
                  <CheckSealIcon size={12} color="#2d8a6e" />
                  <span>{T(lang, '今日所宜', 'Auspicious (Yi)')}</span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {almanac.yi.map((item, i) => (
                    <span
                      key={i}
                      className="px-2 py-0.5 rounded text-[11px] bg-emerald-500/10 border border-emerald-500/25 text-emerald-800 dark:text-emerald-300 font-serif"
                    >
                      {item}
                    </span>
                  ))}
                </div>
              </div>

              <div>
                <div className="text-[11px] text-rose-700 dark:text-rose-400 font-bold mb-1.5 flex items-center gap-1 font-serif">
                  <CloseIcon size={12} color="#c0392b" />
                  <span>{T(lang, '今日所忌', 'Avoid (Ji)')}</span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {almanac.ji.map((item, i) => (
                    <span
                      key={i}
                      className="px-2 py-0.5 rounded text-[11px] bg-rose-500/10 border border-rose-500/25 text-rose-800 dark:text-rose-300 font-serif"
                    >
                      {item}
                    </span>
                  ))}
                </div>
              </div>

              {needsBirthProfile && (
                <Link
                  href="/profile"
                  className="text-[11px] font-serif text-gold hover:underline underline-offset-2 pt-0.5"
                >
                  {T(lang, '補充生辰看個人流日 →', 'Add birth info for daily flow →')}
                </Link>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  )
}
