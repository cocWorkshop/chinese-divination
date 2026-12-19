'use client'

import { useState, useMemo, useEffect, useRef } from 'react'
import Link from 'next/link'
import { T } from '@/lib/i18n'
import {
  AUSPICIOUS_QUERY_OPTIONS,
  MAX_ALMANAC_YEAR,
  MIN_ALMANAC_YEAR,
  formatDateKey,
  getCurrentShichenIndex,
  getPerpetualDayDetail,
  getPerpetualMonthGrid,
  getYearHolidayJumpOptions,
  shiftSolarDate,
} from '@/lib/perpetualAlmanac'

export interface PerpetualAlmanacSectionProps {
  lang: string
  /** Optional initial date (useful for deterministic rendering or testing). */
  initialDate?: { year: number; month: number; day: number }
}

const YEAR_LIST = Array.from(
  { length: MAX_ALMANAC_YEAR - MIN_ALMANAC_YEAR + 1 },
  (_, i) => MIN_ALMANAC_YEAR + i,
)
const MONTH_LIST = Array.from({ length: 12 }, (_, i) => i + 1)
const MONTH_NAMES_EN = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
] as const

function getTodayParts(): { year: number; month: number; day: number } {
  const now = new Date()
  return {
    year: now.getFullYear(),
    month: now.getMonth() + 1,
    day: now.getDate(),
  }
}

/**
 * Plan A — Dual-Chamber Perpetual Almanac & Daily Oracle Hexagram (左右雙殿)
 *
 * - Desktop (`lg+`): Fixed `max-w-[1120px]` × `h-[620px]` split sanctuary with
 *   a strictly 6-row (42-cell) calendar + Daily Hexagram anchor on the left, and
 *   fixed-height scrollable Yi/Ji chambers, 3-column classical metadata matrix,
 *   and floating-popover 13-Shichen strip on the right — zero layout shift across
 *   any date, month, or interaction.
 * - Mobile (`< lg`): Omits the left monthly grid and condenses secondary metadata
 *   into a serene, single-screen card with day stepping, Yi/Ji, core verdict, and
 *   the integrated Daily Oracle Hexagram CTA.
 */
export default function PerpetualAlmanacSection({
  lang,
  initialDate,
}: PerpetualAlmanacSectionProps) {
  const [today, setToday] = useState<{ year: number; month: number; day: number }>(
    () => initialDate ?? getTodayParts(),
  )
  const [selected, setSelected] = useState<{ year: number; month: number; day: number }>(
    () => initialDate ?? getTodayParts(),
  )
  const [viewYear, setViewYear] = useState<number>(() => (initialDate ?? getTodayParts()).year)
  const [viewMonth, setViewMonth] = useState<number>(() => (initialDate ?? getTodayParts()).month)
  const [auspiciousQuery, setAuspiciousQuery] = useState<string>('')
  const [expandedShichenIdx, setExpandedShichenIdx] = useState<number | null>(null)
  const [currentHour, setCurrentHour] = useState<number | null>(null)
  const shichenWrapRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const now = new Date()
    setCurrentHour(now.getHours())
    if (!initialDate) {
      const clientToday = {
        year: now.getFullYear(),
        month: now.getMonth() + 1,
        day: now.getDate(),
      }
      setToday(clientToday)
      setSelected(clientToday)
      setViewYear(clientToday.year)
      setViewMonth(clientToday.month)
    }
  }, [initialDate])

  // Dismiss floating Shichen popover on outside click or Escape key
  useEffect(() => {
    if (expandedShichenIdx === null) return
    const handlePointerDown = (e: PointerEvent) => {
      if (shichenWrapRef.current && !shichenWrapRef.current.contains(e.target as Node)) {
        setExpandedShichenIdx(null)
      }
    }
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setExpandedShichenIdx(null)
    }
    document.addEventListener('pointerdown', handlePointerDown)
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [expandedShichenIdx])

  const todayKey = formatDateKey(today.year, today.month, today.day)
  const selectedKey = formatDateKey(selected.year, selected.month, selected.day)
  const isSelectedToday = selectedKey === todayKey
  const isViewingToday = isSelectedToday && viewYear === today.year && viewMonth === today.month

  const dayDetail = useMemo(
    () => getPerpetualDayDetail(selected.year, selected.month, selected.day),
    [selected.year, selected.month, selected.day],
  )

  const monthCells = useMemo(
    () => getPerpetualMonthGrid(viewYear, viewMonth, auspiciousQuery),
    [viewYear, viewMonth, auspiciousQuery],
  )

  const yearJumpOptions = useMemo(() => getYearHolidayJumpOptions(viewYear), [viewYear])

  const queryMatchCount = useMemo(() => {
    if (!auspiciousQuery) return 0
    return monthCells.filter((c) => c.inCurrentMonth && c.matchesQuery).length
  }, [monthCells, auspiciousQuery])

  const currentShichenIdx = useMemo(() => {
    if (!isSelectedToday || currentHour === null) return -1
    return getCurrentShichenIndex(currentHour)
  }, [isSelectedToday, currentHour])

  const activeShichen =
    expandedShichenIdx !== null ? (dayDetail.shichenList[expandedShichenIdx] ?? null) : null

  const selectDate = (year: number, month: number, day: number) => {
    setSelected({ year, month, day })
    setViewYear(year)
    setViewMonth(month)
    setExpandedShichenIdx(null)
  }

  const handleStepDay = (deltaDays: number) => {
    const next = shiftSolarDate(selected.year, selected.month, selected.day, deltaDays)
    selectDate(next.year, next.month, next.day)
  }

  const handleStepMonth = (deltaMonths: number) => {
    let nextMonth = viewMonth + deltaMonths
    let nextYear = viewYear
    while (nextMonth < 1) {
      nextMonth += 12
      nextYear -= 1
    }
    while (nextMonth > 12) {
      nextMonth -= 12
      nextYear += 1
    }
    if (nextYear < MIN_ALMANAC_YEAR || nextYear > MAX_ALMANAC_YEAR) return
    setViewYear(nextYear)
    setViewMonth(nextMonth)
  }

  const handleBackToToday = () => {
    const fresh = initialDate ?? getTodayParts()
    setToday(fresh)
    selectDate(fresh.year, fresh.month, fresh.day)
  }

  const handleYearJump = (dateKey: string) => {
    if (!dateKey) return
    const [y, m, d] = dateKey.split('-').map(Number)
    if (y && m && d) {
      selectDate(y, m, d)
    }
  }

  const weekdayHeaders = T(
    lang,
    ['日', '一', '二', '三', '四', '五', '六'],
    ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
  )

  const hexagramLabel = isSelectedToday
    ? T(lang, '今日天機卦', "Today's Hexagram")
    : T(lang, '當日天機卦', "Day's Hexagram")

  const selectClass =
    'h-[30px] rounded-lg border border-gold/25 bg-[var(--bg-surface)] px-2 text-xs font-serif text-foreground hover:border-gold/55 focus:outline-none focus-visible:ring-1 focus-visible:ring-gold/55 cursor-pointer transition-colors'

  return (
    <div
      data-testid="perpetual-almanac"
      className="w-full max-w-[1120px] mx-auto oriental-sanctuary-card overflow-hidden lg:h-[620px] lg:grid lg:grid-cols-[460px_minmax(0,1fr)] xl:grid-cols-[470px_minmax(0,1fr)]"
    >
      {/* ════════════════════════════════════════════════════════════════
          LEFT CHAMBER (Desktop lg+ only): Fixed 6-Row Calendar + Daily Hexagram
      ════════════════════════════════════════════════════════════════ */}
      <div
        data-testid="almanac-left-calendar"
        className="hidden lg:flex lg:flex-col h-full min-h-0 border-r border-gold/15 px-5 py-4"
      >
        {/* Row 1: Year / Month Navigation + Today Button */}
        <div className="flex items-center justify-between gap-2 h-[32px] shrink-0">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => handleStepMonth(-1)}
              aria-label={T(lang, '上一個月', 'Previous month')}
              className="w-[30px] h-[30px] rounded-lg border border-gold/25 bg-foreground/[0.02] hover:border-gold/55 hover:bg-gold/10 text-gold flex items-center justify-center transition-colors cursor-pointer"
            >
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                <polyline points="15 18 9 12 15 6" />
              </svg>
            </button>

            <select
              aria-label={T(lang, '選擇年份', 'Select year')}
              value={viewYear}
              onChange={(e) => setViewYear(Number(e.target.value))}
              className={selectClass}
            >
              {YEAR_LIST.map((y) => (
                <option key={y} value={y} className="bg-[var(--bg-surface)] text-foreground">
                  {T(lang, `${y}年`, `${y}`)}
                </option>
              ))}
            </select>

            <select
              aria-label={T(lang, '選擇月份', 'Select month')}
              value={viewMonth}
              onChange={(e) => setViewMonth(Number(e.target.value))}
              className={selectClass}
            >
              {MONTH_LIST.map((m) => (
                <option key={m} value={m} className="bg-[var(--bg-surface)] text-foreground">
                  {T(lang, `${m}月`, MONTH_NAMES_EN[m - 1])}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => handleStepMonth(1)}
              aria-label={T(lang, '下一個月', 'Next month')}
              className="w-[30px] h-[30px] rounded-lg border border-gold/25 bg-foreground/[0.02] hover:border-gold/55 hover:bg-gold/10 text-gold flex items-center justify-center transition-colors cursor-pointer"
            >
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                <polyline points="9 18 15 12 9 6" />
              </svg>
            </button>
          </div>

          <button
            type="button"
            onClick={handleBackToToday}
            disabled={isViewingToday}
            className={`h-[30px] px-2.5 rounded-lg border text-xs font-serif transition-all ${
              isViewingToday
                ? 'border-gold/15 bg-transparent text-foreground/35 cursor-default'
                : 'border-gold/40 bg-gold/10 hover:bg-gold/20 text-gold cursor-pointer'
            }`}
          >
            {T(lang, '返回今天', 'Today')}
          </button>
        </div>

        {/* Row 2: Auspicious Filter & Festival/Term Quick Jump */}
        <div className="flex items-center justify-between gap-2 h-[32px] shrink-0 mt-2 mb-3">
          <div className="flex items-center gap-1.5 min-w-0">
            <select
              aria-label={T(lang, '吉日查詢', 'Auspicious Day Filter')}
              value={auspiciousQuery}
              onChange={(e) => setAuspiciousQuery(e.target.value)}
              className={selectClass}
            >
              <option value="" className="bg-[var(--bg-surface)] text-foreground">
                {T(lang, '吉日查詢', 'Find Auspicious')}
              </option>
              {AUSPICIOUS_QUERY_OPTIONS.map((opt) => (
                <option key={opt.key} value={opt.key} className="bg-[var(--bg-surface)] text-foreground">
                  {T(lang, opt.labelZh, opt.labelEn)}
                </option>
              ))}
            </select>

            {auspiciousQuery && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-serif bg-emerald-500/15 border border-emerald-500/35 text-emerald-700 dark:text-emerald-300 shrink-0">
                <span>{T(lang, `${queryMatchCount} 日`, `${queryMatchCount}d`)}</span>
                <button
                  type="button"
                  onClick={() => setAuspiciousQuery('')}
                  aria-label={T(lang, '清除吉日篩選', 'Clear filter')}
                  className="hover:text-foreground cursor-pointer"
                >
                  ×
                </button>
              </span>
            )}
          </div>

          <select
            aria-label={T(lang, '假期與節氣查詢', 'Festivals & Solar Terms')}
            value=""
            onChange={(e) => handleYearJump(e.target.value)}
            className={`${selectClass} max-w-[168px]`}
          >
            <option value="" className="bg-[var(--bg-surface)] text-foreground">
              {T(lang, '假期 / 節氣跳轉', 'Festivals & Terms')}
            </option>
            {yearJumpOptions.map((opt) => (
              <option
                key={`${opt.dateKey}-${opt.labelZh}`}
                value={opt.dateKey}
                className="bg-[var(--bg-surface)] text-foreground"
              >
                {T(
                  lang,
                  `${opt.month}月${opt.day}日 · ${opt.labelZh}`,
                  `${MONTH_NAMES_EN[opt.month - 1]} ${opt.day} · ${opt.labelEn}`,
                )}
              </option>
            ))}
          </select>
        </div>

        {/* Row 3: Fixed 6-Row × 7-Column Calendar Grid (42 Cells = Zero Height Shift) */}
        <div className="flex-1 flex flex-col min-h-0">
          <div className="grid grid-cols-7 gap-1 mb-1.5 shrink-0">
            {weekdayHeaders.map((wd, idx) => (
              <div
                key={wd}
                className={`text-center text-[11px] font-serif py-0.5 ${
                  idx === 0 || idx === 6 ? 'text-gold/85' : 'text-foreground/50'
                }`}
              >
                {wd}
              </div>
            ))}
          </div>

          <div
            data-testid="almanac-month-grid"
            className="flex-1 grid grid-cols-7 grid-rows-6 gap-1 min-h-0"
          >
            {monthCells.map((cell) => {
              const isSelected = cell.dateKey === selectedKey
              const isToday = cell.dateKey === todayKey
              const lunarTextClass =
                cell.lunarLabelKind === 'festival'
                  ? 'text-rose-700 dark:text-rose-400 font-medium'
                  : cell.lunarLabelKind === 'solarTerm'
                    ? 'text-gold font-medium'
                    : cell.lunarLabelKind === 'lunarMonth'
                      ? 'text-foreground/75 font-medium'
                      : 'text-foreground/45'

              return (
                <button
                  key={cell.dateKey}
                  type="button"
                  onClick={() => selectDate(cell.year, cell.month, cell.day)}
                  aria-label={`${cell.dateKey} ${cell.lunarLabel}`}
                  aria-pressed={isSelected}
                  className={`relative rounded-[10px] border px-0.5 py-0.5 flex flex-col items-center justify-center min-h-0 transition-all cursor-pointer focus:outline-none focus-visible:ring-1 focus-visible:ring-gold/70 ${
                    isSelected
                      ? 'border-gold/80 bg-gold/[0.16] shadow-[0_0_12px_rgba(212,168,83,0.14)] z-10'
                      : cell.matchesQuery && cell.inCurrentMonth
                        ? 'border-emerald-500/45 bg-emerald-500/[0.09] hover:bg-emerald-500/[0.15]'
                        : cell.inCurrentMonth
                          ? 'border-transparent hover:border-gold/30 hover:bg-gold/[0.07]'
                          : 'border-transparent opacity-30 hover:opacity-60'
                  }`}
                >
                  {isToday && (
                    <span
                      className="absolute top-[2px] left-[4px] text-[9px] font-serif leading-none text-gold font-semibold"
                      suppressHydrationWarning
                    >
                      {T(lang, '今', 'T')}
                    </span>
                  )}
                  {cell.matchesQuery && cell.inCurrentMonth ? (
                    <span className="absolute top-[2px] right-[4px] text-[9px] font-serif leading-none text-emerald-700 dark:text-emerald-300 font-semibold">
                      宜
                    </span>
                  ) : cell.holidayStatus === 'rest' ? (
                    <span className="absolute top-[2px] right-[4px] text-[9px] font-serif leading-none text-emerald-700/80 dark:text-emerald-400/80">
                      休
                    </span>
                  ) : cell.holidayStatus === 'work' ? (
                    <span className="absolute top-[2px] right-[4px] text-[9px] font-serif leading-none text-foreground/45">
                      班
                    </span>
                  ) : null}

                  <span
                    className={`text-[13px] font-serif leading-tight tabular-nums ${
                      isSelected
                        ? 'text-gold font-semibold'
                        : cell.isWeekend
                          ? 'text-gold/90'
                          : 'text-foreground/90'
                    }`}
                  >
                    {cell.day}
                  </span>
                  <span
                    className={`text-[10px] font-serif leading-tight truncate max-w-full ${lunarTextClass}`}
                  >
                    {cell.lunarLabel}
                  </span>
                </button>
              )
            })}
          </div>
        </div>

        {/* Row 4: Integrated Today's Oracle Hexagram Anchor (Fixed Height 86px) */}
        <div
          data-testid="almanac-hexagram-desktop"
          className="h-[86px] shrink-0 mt-3 pt-3 border-t border-gold/15 flex items-center justify-between gap-3"
        >
          <div className="flex items-center gap-3 min-w-0">
            <span
              className="text-[38px] leading-none text-gold font-serif select-none shrink-0"
              aria-hidden="true"
            >
              {dayDetail.dailyHexagram.symbol}
            </span>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 font-serif text-xs truncate">
                <span className="text-gold font-semibold shrink-0">{hexagramLabel}</span>
                <span className="text-foreground font-semibold shrink-0">
                  {dayDetail.dailyHexagram.name}
                </span>
                <span className="text-foreground/55 truncate">
                  · {dayDetail.dailyHexagram.summary}
                </span>
              </div>
              <p className="text-[11px] text-foreground/50 font-serif truncate mt-1">
                {dayDetail.dailyHexagram.image}
              </p>
            </div>
          </div>

          <Link
            href="/divination/iching"
            className="shrink-0 px-3 py-1.5 rounded-lg bg-gold/15 hover:bg-gradient-to-r hover:from-[#e5bf69] hover:via-[#f0d38c] hover:to-[#d4a853] border border-gold/30 hover:border-[#c89b3c]/60 text-gold hover:text-[#241807] text-xs font-serif font-medium whitespace-nowrap transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-gold/70"
          >
            {T(lang, '易經起卦 →', 'I Ching Oracle →')}
          </Link>
        </div>
      </div>

      {/* ════════════════════════════════════════════════════════════════
          RIGHT CHAMBER: Selected Day Almanac (Full on lg+, Streamlined on Mobile)
      ════════════════════════════════════════════════════════════════ */}
      <div className="flex flex-col h-full min-h-0 bg-gold/[0.025] dark:bg-gold/[0.03]">
        {/* 1. Hero Date Header (Fixed 138px on desktop; compact on mobile) */}
        <div className="px-4 py-4 sm:px-6 lg:h-[138px] lg:shrink-0 border-b border-gold/15 flex items-center justify-between gap-3 sm:gap-5">
          {/* Day Stepper + Big Numeral */}
          <div className="flex items-center gap-2 sm:gap-3.5 shrink-0">
            <button
              type="button"
              onClick={() => handleStepDay(-1)}
              aria-label={T(lang, '前一天', 'Previous day')}
              className="w-8 h-8 rounded-full border border-gold/25 bg-foreground/[0.02] hover:bg-gold/15 hover:border-gold/55 text-gold flex items-center justify-center transition-all cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-gold/60"
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                <polyline points="15 18 9 12 15 6" />
              </svg>
            </button>

            <div
              data-testid="almanac-day-number"
              className="text-5xl sm:text-6xl lg:text-[64px] font-serif font-semibold leading-none tracking-tight text-gold tabular-nums min-w-[54px] sm:min-w-[70px] text-center select-none"
              suppressHydrationWarning
            >
              {dayDetail.day}
            </div>

            <button
              type="button"
              onClick={() => handleStepDay(1)}
              aria-label={T(lang, '後一天', 'Next day')}
              className="w-8 h-8 rounded-full border border-gold/25 bg-foreground/[0.02] hover:bg-gold/15 hover:border-gold/55 text-gold flex items-center justify-center transition-all cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-gold/60"
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                <polyline points="9 18 15 12 9 6" />
              </svg>
            </button>
          </div>

          {/* Solar / Lunar / GanZhi / PengZu Info */}
          <div className="flex-1 min-w-0 font-serif space-y-1">
            <div className="flex items-center flex-wrap gap-1.5">
              <span
                data-testid="almanac-solar-header"
                className="text-[11px] sm:text-xs text-foreground/55 tracking-wide"
                suppressHydrationWarning
              >
                {T(
                  lang,
                  `公曆 ${dayDetail.year}年${dayDetail.month}月${dayDetail.day}日 · ${dayDetail.weekdayZh} · 第${dayDetail.isoWeek}週`,
                  `${MONTH_NAMES_EN[dayDetail.month - 1]} ${dayDetail.day}, ${dayDetail.year} · ${dayDetail.weekdayEn} · Wk ${dayDetail.isoWeek}`,
                )}
              </span>
              {dayDetail.solarTerm && (
                <span className="px-1.5 py-0.5 rounded-full text-[10px] bg-gold/15 border border-gold/30 text-gold leading-none">
                  {dayDetail.solarTerm}
                </span>
              )}
              {dayDetail.festivals.slice(0, 1).map((fest) => (
                <span
                  key={fest}
                  className="px-1.5 py-0.5 rounded-full text-[10px] bg-rose-500/[0.12] border border-rose-500/30 text-rose-700 dark:text-rose-300 leading-none"
                >
                  {fest}
                </span>
              ))}
              {!isSelectedToday && (
                <button
                  type="button"
                  onClick={handleBackToToday}
                  className="lg:hidden px-1.5 py-0.5 rounded text-[10px] border border-gold/35 bg-gold/10 text-gold leading-none cursor-pointer"
                >
                  {T(lang, '回今日', 'Today')}
                </button>
              )}
            </div>

            <div className="text-sm sm:text-base font-semibold text-foreground/95 truncate">
              {T(lang, '農曆 ', 'Lunar ')}
              {dayDetail.lunarYearZh} {dayDetail.zodiacYearZh}
              {T(lang, '年 ', ' ')}
              {dayDetail.lunarMonthZh}
              {dayDetail.lunarDayZh}
            </div>

            <div
              data-testid="almanac-pillars"
              className="text-xs text-foreground/75 truncate"
            >
              <span>
                {dayDetail.ganZhiYear}年（{dayDetail.zodiacYearExact}）
              </span>
              <span className="mx-1.5 text-gold/40">·</span>
              <span>
                {dayDetail.ganZhiMonth}月（{dayDetail.zodiacMonth}）
              </span>
              <span className="mx-1.5 text-gold/40">·</span>
              <span className="text-gold font-medium">
                {dayDetail.ganZhiDay}日（{dayDetail.zodiacDay}）
              </span>
            </div>

            {/* PengZu Baiji — shown cleanly on desktop, omitted on compact mobile */}
            <div className="hidden lg:block text-[11px] text-foreground/50 truncate">
              <span>{T(lang, '彭祖百忌：', 'Peng Zu: ')}</span>
              <span>
                {dayDetail.pengZuGan} · {dayDetail.pengZuZhi}
              </span>
            </div>
          </div>
        </div>

        {/* 2. Fixed-Height 宜 / 忌 Chambers */}
        <div className="grid grid-cols-2 divide-x divide-gold/15 border-b border-gold/15 lg:h-[164px] lg:shrink-0">
          {/* 宜 */}
          <div className="px-4 py-3.5 sm:px-5 flex flex-col min-h-0">
            <div className="flex items-center gap-2 mb-2 shrink-0">
              <span
                className="inline-flex items-center justify-center w-7 h-7 rounded-full border border-emerald-600/35 dark:border-emerald-400/35 bg-emerald-600/10 dark:bg-emerald-500/[0.14] text-emerald-800 dark:text-emerald-300 font-serif text-sm font-semibold select-none"
                aria-label={T(lang, '宜', 'Auspicious')}
              >
                宜
              </span>
              <span className="hidden lg:inline text-[11px] font-serif text-foreground/45">
                {T(lang, `共 ${dayDetail.yi.length} 項`, `${dayDetail.yi.length} items`)}
              </span>
            </div>
            <div
              data-testid="almanac-yi-list"
              className="flex flex-wrap content-start gap-x-2.5 gap-y-1 text-xs font-serif text-foreground/85 leading-relaxed lg:flex-1 lg:overflow-y-auto pr-1"
            >
              {dayDetail.yi.map((item, idx) => (
                <span
                  key={`${item}-${idx}`}
                  className={`${idx >= 8 ? 'hidden lg:inline' : ''} ${
                    auspiciousQuery && item === auspiciousQuery
                      ? 'text-emerald-700 dark:text-emerald-300 font-semibold underline underline-offset-2'
                      : ''
                  }`}
                >
                  {item}
                </span>
              ))}
            </div>
          </div>

          {/* 忌 */}
          <div className="px-4 py-3.5 sm:px-5 flex flex-col min-h-0">
            <div className="flex items-center gap-2 mb-2 shrink-0">
              <span
                className="inline-flex items-center justify-center w-7 h-7 rounded-full border border-rose-600/35 dark:border-rose-400/35 bg-rose-600/10 dark:bg-rose-500/[0.14] text-rose-800 dark:text-rose-300 font-serif text-sm font-semibold select-none"
                aria-label={T(lang, '忌', 'Avoid')}
              >
                忌
              </span>
              <span className="hidden lg:inline text-[11px] font-serif text-foreground/45">
                {T(lang, `共 ${dayDetail.ji.length} 項`, `${dayDetail.ji.length} items`)}
              </span>
            </div>
            <div
              data-testid="almanac-ji-list"
              className="flex flex-wrap content-start gap-x-2.5 gap-y-1 text-xs font-serif text-foreground/85 leading-relaxed lg:flex-1 lg:overflow-y-auto pr-1"
            >
              {dayDetail.ji.map((item, idx) => (
                <span
                  key={`${item}-${idx}`}
                  className={idx >= 8 ? 'hidden lg:inline' : ''}
                >
                  {item}
                </span>
              ))}
            </div>
          </div>
        </div>

        {/* 3. Desktop-Only 3-Column Classical Matrix (五行胎神沖煞 | 吉神凶煞 | 諸神方位) */}
        <div className="hidden lg:grid lg:grid-cols-[1.12fr_1.04fr_0.84fr] divide-x divide-gold/15 border-b border-gold/15 flex-1 min-h-0 font-serif">
          {/* Col 1: 五行 · 胎神 · 沖煞 */}
          <div className="px-4 py-3 flex flex-col justify-center gap-1.5 text-[11.5px] min-h-0">
            <div className="text-[11px] font-semibold tracking-wider text-gold">
              {T(lang, '五行 · 胎神 · 沖煞', 'Element · Fetal · Clash')}
            </div>
            <div className="text-foreground/80 truncate">
              <span className="text-foreground/45">{T(lang, '納音執位：', 'NaYin: ')}</span>
              <span>
                {dayDetail.naYin} · {dayDetail.zhiXing}執位
              </span>
            </div>
            <div className="text-foreground/80 truncate">
              <span className="text-foreground/45">{T(lang, '今日胎神：', 'Fetal: ')}</span>
              <span>{dayDetail.taiShen}</span>
            </div>
            <div className="text-foreground/80 truncate">
              <span className="text-foreground/45">{T(lang, '日沖日煞：', 'Clash: ')}</span>
              <span>
                {dayDetail.chong} · 煞{dayDetail.sha}
              </span>
            </div>
          </div>

          {/* Col 2: 吉神宜趨 · 凶煞宜忌 */}
          <div className="px-4 py-3 flex flex-col justify-center gap-1.5 text-[11.5px] min-h-0 overflow-y-auto">
            <div className="text-[11px] font-semibold tracking-wider text-gold">
              {T(lang, '吉神宜趨 · 凶煞宜忌', 'Auspicious & Cautionary Spirits')}
            </div>
            <div className="text-foreground/80 leading-snug line-clamp-2">
              <span className="text-emerald-700 dark:text-emerald-400">
                {T(lang, '吉神：', 'Good: ')}
              </span>
              <span>{dayDetail.jiShen.join('、') || '無'}</span>
            </div>
            <div className="text-foreground/80 leading-snug line-clamp-2">
              <span className="text-rose-700 dark:text-rose-400">
                {T(lang, '凶煞：', 'Sha: ')}
              </span>
              <span>{dayDetail.xiongSha.join('、') || '無'}</span>
            </div>
          </div>

          {/* Col 3: 諸神方位 */}
          <div className="px-4 py-3 flex flex-col justify-center gap-1.5 text-[11px] min-h-0">
            <div className="text-[11px] font-semibold tracking-wider text-gold">
              {T(lang, '財神方位', 'Deity Directions')}
            </div>
            <div className="grid grid-cols-2 gap-x-2 gap-y-1 text-foreground/75">
              <span>
                {T(lang, '財神', 'Wealth')}{' '}
                <strong className="text-gold font-semibold">{dayDetail.directions.cai}</strong>
              </span>
              <span>
                {T(lang, '喜神', 'Joy')} {dayDetail.directions.xi}
              </span>
              <span>
                {T(lang, '福神', 'Luck')} {dayDetail.directions.fu}
              </span>
              <span>
                {T(lang, '陽貴', 'Y-Gui')} {dayDetail.directions.yangGui}
              </span>
              <span className="col-span-2">
                {T(lang, '陰貴神', 'Yin Gui')} {dayDetail.directions.yinGui}
              </span>
            </div>
          </div>
        </div>

        {/* 4. Desktop-Only Shichen Strip (Floating Popover = 0px Layout Shift) + Verdict */}
        <div className="hidden lg:flex lg:flex-col justify-between px-5 py-3 lg:h-[132px] lg:shrink-0">
          <div ref={shichenWrapRef} className="relative">
            {/* Floating Upward Popover for Selected Shichen */}
            {activeShichen && (
              <div
                data-testid="shichen-detail-drawer"
                role="dialog"
                aria-label={T(lang, '時辰宜忌詳情', 'Shichen details')}
                className="absolute left-0 right-0 bottom-[calc(100%+8px)] z-30 rounded-xl border border-gold/55 bg-[var(--bg-elevated)] shadow-2xl px-3.5 py-2.5 text-[11.5px] font-serif space-y-1"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center flex-wrap gap-x-2 gap-y-0.5">
                    <span className="text-gold font-semibold">
                      {activeShichen.ganZhi}時（{activeShichen.timeRange}）
                    </span>
                    <span className="text-foreground/65">
                      {T(lang, '值神', 'Deity')} {activeShichen.tianShen} · {activeShichen.tianShenType}
                      {activeShichen.luck}
                    </span>
                    <span className="text-foreground/50">
                      {T(lang, '沖', 'Clash')} {activeShichen.chong} · {T(lang, '煞', 'Sha')}
                      {activeShichen.sha}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setExpandedShichenIdx(null)}
                    className="text-foreground/50 hover:text-gold text-[11px] shrink-0 cursor-pointer"
                  >
                    {T(lang, '收起 ×', 'Close ×')}
                  </button>
                </div>
                <div className="flex flex-wrap gap-x-4 gap-y-0.5">
                  <span className="text-emerald-700 dark:text-emerald-400">
                    {T(lang, '宜：', 'Yi: ')}
                    <span className="text-foreground/80">{activeShichen.yi.join('、')}</span>
                  </span>
                  <span className="text-rose-700 dark:text-rose-400">
                    {T(lang, '忌：', 'Ji: ')}
                    <span className="text-foreground/80">{activeShichen.ji.join('、')}</span>
                  </span>
                </div>
              </div>
            )}

            <div className="flex items-center justify-between mb-1">
              <span className="text-[11px] font-serif font-semibold tracking-wider text-gold">
                {T(lang, '時辰宜忌', 'Hourly Auspiciousness')}
              </span>
              <span className="text-[10px] font-serif text-foreground/45">
                {T(lang, '點擊任一時辰檢視詳情', 'Click any hour for details')}
              </span>
            </div>

            <div className="grid grid-cols-[repeat(13,minmax(0,1fr))] gap-0.5">
              {dayDetail.shichenList.map((sc) => {
                const isExpanded = expandedShichenIdx === sc.index
                const isCurrent = currentShichenIdx === sc.index
                const stem = sc.ganZhi.slice(0, 1)
                const branch = sc.ganZhi.slice(1, 2)
                const isJi = sc.luck === '吉'

                return (
                  <button
                    key={`${sc.ganZhi}-${sc.index}`}
                    type="button"
                    onClick={() =>
                      setExpandedShichenIdx((prev) => (prev === sc.index ? null : sc.index))
                    }
                    title={`${sc.ganZhi}時 (${sc.timeRange}) ${sc.tianShenType}${sc.luck}`}
                    aria-pressed={isExpanded}
                    className={`flex flex-col items-center justify-center py-1 px-0.5 rounded-lg border text-[10px] leading-[1.15] font-serif transition-all cursor-pointer focus:outline-none focus-visible:ring-1 focus-visible:ring-gold/60 ${
                      isExpanded
                        ? 'border-gold/75 bg-gold/[0.18] text-foreground'
                        : isCurrent
                          ? 'border-gold/45 bg-gold/10 text-gold'
                          : 'border-transparent hover:border-gold/25 hover:bg-foreground/[0.04] text-foreground/75'
                    }`}
                  >
                    <span>{stem}</span>
                    <span>{branch}</span>
                    <span
                      className={
                        isJi
                          ? 'text-emerald-700 dark:text-emerald-400 font-semibold mt-0.5'
                          : 'text-rose-700/80 dark:text-rose-400/80 mt-0.5'
                      }
                    >
                      {sc.luck}
                    </span>
                  </button>
                )
              })}
            </div>
          </div>

          {/* Huangdao Verdict Pill */}
          <div
            data-testid="almanac-verdict"
            className="rounded-lg border border-gold/15 bg-[var(--bg-surface)]/75 px-3 py-1.5 text-center font-serif text-[11.5px] text-foreground/80 truncate"
          >
            {dayDetail.isHuangDao ? (
              <>
                {T(lang, '今日值神「', 'Duty Deity ')}
                <span className="text-gold font-semibold">{dayDetail.tianShen}</span>
                {T(lang, '」，為 ', ' · ')}
                <span className="text-emerald-700 dark:text-emerald-400 font-semibold">
                  {T(lang, '黃道日', 'Huangdao Day')}
                </span>
                {T(lang, '（黃曆主吉）', ' (Favorable)')}
              </>
            ) : (
              <>
                {T(lang, '今日值神「', 'Duty Deity ')}
                <span className="text-gold font-semibold">{dayDetail.tianShen}</span>
                {T(lang, '」，為 ', ' · ')}
                <span className="text-rose-700 dark:text-rose-400 font-semibold">
                  {T(lang, '黑道日', 'Heidao Day')}
                </span>
                {T(lang, '（行事宜斟酌）', ' (Proceed Mindfully)')}
              </>
            )}
            <span className="text-foreground/45 ml-2">
              {T(lang, '· 擇日宜兼顧具體宜忌', '· Check specific Yi/Ji')}
            </span>
          </div>
        </div>

        {/* 5. Mobile-Only Streamlined Summary + Integrated Daily Oracle Hexagram */}
        <div className="flex flex-col lg:hidden">
          {/* Concise Almanac Essentials */}
          <div className="px-4 py-3 border-b border-gold/15 space-y-2 font-serif text-xs">
            <div className="flex items-center justify-between flex-wrap gap-x-3 gap-y-1 text-foreground/75">
              <span>
                <span className="text-foreground/45">{T(lang, '五行：', 'Element: ')}</span>
                {dayDetail.naYin} · {dayDetail.zhiXing}執位
              </span>
              <span>
                <span className="text-foreground/45">{T(lang, '沖煞：', 'Clash: ')}</span>
                {dayDetail.chong} 煞{dayDetail.sha}
              </span>
              <span>
                <span className="text-foreground/45">{T(lang, '財神：', 'Wealth: ')}</span>
                <span className="text-gold font-medium">{dayDetail.directions.cai}</span>
              </span>
            </div>

            <div className="rounded-lg border border-gold/15 bg-[var(--bg-surface)]/70 px-3 py-1.5 text-center text-[11px] text-foreground/80">
              {dayDetail.isHuangDao ? (
                <>
                  {T(lang, '值神「', 'Deity ')}
                  <span className="text-gold font-semibold">{dayDetail.tianShen}</span>
                  {T(lang, '」· ', ' · ')}
                  <span className="text-emerald-700 dark:text-emerald-400 font-semibold">
                    {T(lang, '黃道日（黃曆主吉）', 'Huangdao Auspicious Day')}
                  </span>
                </>
              ) : (
                <>
                  {T(lang, '值神「', 'Deity ')}
                  <span className="text-gold font-semibold">{dayDetail.tianShen}</span>
                  {T(lang, '」· ', ' · ')}
                  <span className="text-rose-700 dark:text-rose-400 font-semibold">
                    {T(lang, '黑道日（行事宜斟酌）', 'Heidao Cautionary Day')}
                  </span>
                </>
              )}
            </div>
          </div>

          {/* Integrated Daily Oracle Hexagram (Mobile) */}
          <div
            data-testid="almanac-hexagram-mobile"
            className="px-4 py-3.5 space-y-3"
          >
            <div className="flex items-start gap-3">
              <span
                className="text-4xl leading-none text-gold font-serif select-none mt-0.5 shrink-0"
                aria-hidden="true"
              >
                {dayDetail.dailyHexagram.symbol}
              </span>
              <div className="min-w-0 font-serif">
                <div className="flex items-baseline flex-wrap gap-x-2 gap-y-0.5">
                  <span className="text-[11px] text-gold font-semibold">{hexagramLabel}</span>
                  <span className="text-sm font-semibold text-foreground">
                    {dayDetail.dailyHexagram.name}
                  </span>
                  <span className="text-xs text-gold/85">
                    · {dayDetail.dailyHexagram.summary}
                  </span>
                </div>
                <p className="text-[11px] text-foreground/55 leading-relaxed line-clamp-2 mt-1">
                  {dayDetail.dailyHexagram.image}
                </p>
              </div>
            </div>

            <Link
              href="/divination/iching"
              className="block w-full py-2 rounded-xl bg-gold/15 hover:bg-gradient-to-r hover:from-[#e5bf69] hover:via-[#f0d38c] hover:to-[#d4a853] border border-gold/30 hover:border-[#c89b3c]/60 text-gold hover:text-[#241807] text-xs text-center font-serif font-medium transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-gold/70"
            >
              {T(lang, '易經起卦 →', 'I Ching Oracle →')}
            </Link>
          </div>
        </div>
      </div>
    </div>
  )
}
