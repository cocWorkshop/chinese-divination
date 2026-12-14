'use client'

import { useState } from 'react'
import { motion } from 'framer-motion'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { useLang } from '../LanguageContext'
import XuanjiChatCard from './XuanjiChatCard'
import SectionDrawer from './SectionDrawer'
import EditorialSectionMatrix from './EditorialSectionMatrix'
import StreamingKeyAdvice from './StreamingKeyAdvice'
import type { DivinationResultProps, FengshuiData } from '@/types/divination'
import { T } from '@/lib/i18n'
import { DivinationIcon, WealthIcon, HealthIcon, MarriageIcon, SparkleIcon } from '@/components/DivinationIcons'

interface FengshuiPalace {
  position: string; positionZh: string; gua: string
  baseStar: number; mountainStar: number; waterStar: number; element: string
}
interface FengshuiChart {
  period: number; periodLabel: string; facing: string; sitting: string
  palaces: FengshuiPalace[]; grid: (FengshuiPalace | null)[][]
  analysis: { wangShan: boolean; wangXiang: boolean; shuangWang: boolean; shanShuiTong: boolean; fuYin: boolean; fanYin: boolean }
}

const NINE_STAR_NAME: Record<number, { zh: string; en: string }> = {
  1: { zh: '一白', en: '1-White' },
  2: { zh: '二黑', en: '2-Black' },
  3: { zh: '三碧', en: '3-Jade' },
  4: { zh: '四綠', en: '4-Green' },
  5: { zh: '五黃', en: '5-Yellow' },
  6: { zh: '六白', en: '6-White' },
  7: { zh: '七赤', en: '7-Red' },
  8: { zh: '八白', en: '8-White' },
  9: { zh: '九紫', en: '9-Purple' },
}

const GUA_SYMBOL: Record<string, string> = {
  巽: '☴', 離: '☲', 离: '☲', 坤: '☷', 震: '☳', 中: '✦', 兌: '☱', 兑: '☱', 艮: '☶', 坎: '☵', 乾: '☰',
}

const starColor = (n: number, period: number): string => {
  const nextPeriod = period === 9 ? 1 : period + 1
  if (n === period) return 'text-emerald-700 dark:text-emerald-400 font-bold'
  if (n === nextPeriod) return 'text-sky-700 dark:text-sky-400 font-semibold'
  if (n === 5) return 'text-rose-700 dark:text-rose-400 font-bold'
  if (n === 2) return 'text-orange-700 dark:text-orange-400 font-semibold'
  if ([1, 4, 6, 8, 9].includes(n)) return 'text-gold font-medium'
  return 'text-[var(--text-secondary)]'
}

/** Deterministic XuanKong star status derived strictly from the calculated stars & period. */
function getPalaceStarTag(palace: FengshuiPalace, period: number, lang: string): { label: string; cls: string } {
  const nextPeriod = period === 9 ? 1 : period + 1
  if (palace.waterStar === period && palace.mountainStar === period) {
    return {
      label: T(lang, '雙星當令', 'Dual Timely'),
      cls: 'border-emerald-700/25 dark:border-emerald-400/30 bg-emerald-700/10 dark:bg-emerald-400/15 text-emerald-800 dark:text-emerald-300',
    }
  }
  if (palace.waterStar === period) {
    return {
      label: T(lang, '旺向財氣', 'Timely Wealth'),
      cls: 'border-emerald-700/25 dark:border-emerald-400/30 bg-emerald-700/10 dark:bg-emerald-400/15 text-emerald-800 dark:text-emerald-300',
    }
  }
  if (palace.mountainStar === period) {
    return {
      label: T(lang, '旺山人丁', 'Timely Health'),
      cls: 'border-emerald-700/25 dark:border-emerald-400/30 bg-emerald-700/10 dark:bg-emerald-400/15 text-emerald-800 dark:text-emerald-300',
    }
  }
  if (palace.waterStar === 5 || palace.mountainStar === 5) {
    return {
      label: T(lang, '五黃宜靜', '5-Yellow'),
      cls: 'border-rose-700/25 dark:border-rose-400/30 bg-rose-700/10 dark:bg-rose-400/15 text-rose-800 dark:text-rose-300',
    }
  }
  if (palace.waterStar === 2 || palace.mountainStar === 2) {
    return {
      label: T(lang, '二黑病符', '2-Black'),
      cls: 'border-orange-700/25 dark:border-orange-400/30 bg-orange-700/10 dark:bg-orange-400/15 text-orange-800 dark:text-orange-300',
    }
  }
  if (palace.waterStar === nextPeriod || palace.mountainStar === nextPeriod) {
    return {
      label: T(lang, '未來生氣', 'Rising Qi'),
      cls: 'border-sky-700/25 dark:border-sky-400/30 bg-sky-700/10 dark:bg-sky-400/15 text-sky-800 dark:text-sky-300',
    }
  }
  if (palace.waterStar === 4 || palace.mountainStar === 4) {
    return {
      label: T(lang, '四綠文昌', '4-Literary'),
      cls: 'border-sky-700/25 dark:border-sky-400/30 bg-sky-700/10 dark:bg-sky-400/15 text-sky-800 dark:text-sky-300',
    }
  }
  return {
    label: T(lang, '平和氣場', 'Balanced'),
    cls: 'border-gold/25 bg-gold/10 text-amber-800 dark:text-amber-200',
  }
}

const roomEnergyPill: Record<string, string> = {
  旺: 'border-emerald-700/25 dark:border-emerald-400/30 bg-emerald-700/10 dark:bg-emerald-400/15 text-emerald-800 dark:text-emerald-300',
  吉: 'border-emerald-700/25 dark:border-emerald-400/30 bg-emerald-700/10 dark:bg-emerald-400/15 text-emerald-800 dark:text-emerald-300',
  次吉: 'border-sky-700/25 dark:border-sky-400/30 bg-sky-700/10 dark:bg-sky-400/15 text-sky-800 dark:text-sky-300',
  平: 'border-amber-700/25 dark:border-amber-400/30 bg-amber-700/10 dark:bg-amber-400/15 text-amber-800 dark:text-amber-300',
  衰: 'border-orange-700/25 dark:border-orange-400/30 bg-orange-700/10 dark:bg-orange-400/15 text-orange-800 dark:text-orange-300',
  煞: 'border-rose-700/25 dark:border-rose-400/30 bg-rose-700/10 dark:bg-rose-400/15 text-rose-800 dark:text-rose-300',
}

function matchesAxis(palace: FengshuiPalace, axisText?: string): boolean {
  if (!axisText) return false
  return axisText.includes(palace.positionZh) || (palace.gua.length > 0 && palace.gua !== '中' && axisText.includes(palace.gua))
}

export default function FengshuiResult({ data, isShared, rawResult, readingId, chatMessages, streaming }: DivinationResultProps) {
  const { lang } = useLang()
  const d = data as unknown as FengshuiData & { fengshuiChart?: FengshuiChart }
  const fsChart = d.fengshuiChart
  const facing = d.flyingStar?.facing || fsChart?.facing || ''

  const flatPalaces = fsChart?.grid ? fsChart.grid.flat() : []
  const [selectedIdx, setSelectedIdx] = useState<number>(() => {
    if (!fsChart || !flatPalaces.length) return 4
    const facingIdx = flatPalaces.findIndex(p => p && matchesAxis(p, fsChart.facing))
    return facingIdx >= 0 ? facingIdx : 4
  })

  return (
    <div className="space-y-2">
      {/* ═══ ① CHART — Unified Oriental Sanctuary Chart Card: Full-Width 3×3 Flying Star Grid First, Inspector & Formations Below ═══ */}
      {fsChart && fsChart.palaces && fsChart.palaces.length > 0 ? (
        <div className="oriental-sanctuary-card p-5 sm:p-6 mb-5">
          <div className="space-y-5">
            {/* Interactive Full-Width Spatial 3×3 Flying Star Grid */}
            <div className="grid grid-cols-3 rounded-xl overflow-hidden border border-[var(--card-border)] bg-gold/15 gap-[1px] w-full">
              {flatPalaces.map((palace, i) => {
                if (!palace) return <div key={i} className="bg-[var(--bg-surface)] min-h-[112px]" />
                const isCenter = palace.position === 'Center'
                const isSelected = i === selectedIdx
                const isFacing = !isCenter && matchesAxis(palace, fsChart.facing)
                const isSitting = !isCenter && matchesAxis(palace, fsChart.sitting)
                const tri = GUA_SYMBOL[palace.gua] || (isCenter ? '✦' : '')
                const tag = getPalaceStarTag(palace, fsChart.period, lang)

                return (
                  <button
                    key={i}
                    type="button"
                    onClick={() => setSelectedIdx(i)}
                    className={`relative p-2.5 sm:p-3.5 min-h-[116px] flex flex-col justify-between text-left cursor-pointer overflow-hidden transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-gold/80 ${
                      isSelected
                        ? 'bg-gold/15 ring-1 ring-inset ring-gold'
                        : isCenter
                        ? 'bg-[var(--bg-primary)] hover:bg-gold/5'
                        : 'bg-[var(--bg-surface)] hover:bg-gold/5'
                    }`}
                  >
                    {isCenter ? (
                      <svg className="absolute inset-0 w-full h-full pointer-events-none opacity-55" viewBox="0 0 120 120" aria-hidden="true">
                        <circle cx="60" cy="60" r="42" fill="none" stroke="var(--card-border)" strokeWidth="0.9" strokeDasharray="2 3" />
                      </svg>
                    ) : (
                      <span className="absolute right-2 bottom-0.5 text-4xl pointer-events-none select-none opacity-[0.06] text-gold" aria-hidden="true">
                        {tri}
                      </span>
                    )}

                    {/* Top: Mountain Star (山) vs Role / Trigram vs Water Star (向) */}
                    <div className="relative z-10 flex items-center justify-between text-xs leading-none">
                      <span className={`inline-flex items-baseline gap-0.5 ${starColor(palace.mountainStar, fsChart.period)}`} title={T(lang, '山星', 'Mountain Star')}>
                        <span className="text-[10px] opacity-60">{T(lang, '山', 'M')}</span>
                        <span className="font-serif text-base font-bold">{palace.mountainStar}</span>
                      </span>
                      {isFacing ? (
                        <span className="px-1.5 py-0.5 rounded text-[10px] font-medium bg-[#2d1f0e] text-[#faf8f0] dark:bg-[#d4a853] dark:text-[#181105]">
                          {T(lang, '向首', 'Face')}
                        </span>
                      ) : isSitting ? (
                        <span className="px-1.5 py-0.5 rounded text-[10px] font-medium border border-gold/40 bg-gold/15 text-gold">
                          {T(lang, '坐山', 'Sit')}
                        </span>
                      ) : (
                        <span className="text-[11px] text-[var(--text-muted)]">{tri}</span>
                      )}
                      <span className={`inline-flex items-baseline gap-0.5 ${starColor(palace.waterStar, fsChart.period)}`} title={T(lang, '向星', 'Water Star')}>
                        <span className="font-serif text-base font-bold">{palace.waterStar}</span>
                        <span className="text-[10px] opacity-60">{T(lang, '向', 'W')}</span>
                      </span>
                    </div>

                    {/* Center: Direction + Gua + Deterministic Star Status Pill */}
                    <div className="relative z-10 text-center my-1.5 space-y-1">
                      <div className="font-serif text-sm font-semibold text-[var(--text-primary)]">
                        {palace.positionZh}
                        <span className="ml-1 text-[11px] font-normal text-[var(--text-muted)]">{palace.gua}</span>
                      </div>
                      <div>
                        <span className={`inline-block px-2 py-0.5 rounded-full border text-[10px] font-medium ${tag.cls}`}>
                          {tag.label}
                        </span>
                      </div>
                    </div>

                    {/* Bottom: Base Period Star Name */}
                    <div className="relative z-10 text-center text-[11px] leading-none text-[var(--text-muted)]">
                      {T(lang, '運星', 'Base')}{' '}
                      <span className={starColor(palace.baseStar, fsChart.period)}>
                        {T(lang, NINE_STAR_NAME[palace.baseStar]?.zh || String(palace.baseStar), NINE_STAR_NAME[palace.baseStar]?.en || String(palace.baseStar))}
                      </span>
                    </div>
                  </button>
                )
              })}
            </div>

            {/* Selected Palace Deterministic Inspector (100% Authentic Star Data) */}
            {(() => {
              const cur = flatPalaces[selectedIdx]
              if (!cur) return null
              const tag = getPalaceStarTag(cur, fsChart.period, lang)
              const tri = GUA_SYMBOL[cur.gua] || ''
              return (
                <div className="p-3.5 rounded-xl border border-gold/20 bg-[var(--accent-bg)] w-full text-xs flex flex-wrap items-center justify-between gap-2">
                  <div className="inline-flex items-center gap-2">
                    <span className="font-serif text-sm font-semibold text-[var(--text-primary)]">
                      {tri} {cur.positionZh}（{cur.gua}{T(lang, '宮', '')}）
                    </span>
                    <span className={`px-2 py-0.5 rounded-full border text-[11px] font-medium ${tag.cls}`}>{tag.label}</span>
                    {cur.element && (
                      <span className="text-[var(--text-muted)]">· {T(lang, '宮位五行', 'Element')}：{cur.element}</span>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[var(--text-secondary)]">
                    <span>
                      {T(lang, '山星', 'Mountain')} <strong className={starColor(cur.mountainStar, fsChart.period)}>{T(lang, NINE_STAR_NAME[cur.mountainStar]?.zh || String(cur.mountainStar), NINE_STAR_NAME[cur.mountainStar]?.en || String(cur.mountainStar))}</strong>
                    </span>
                    <span>
                      {T(lang, '向星', 'Water')} <strong className={starColor(cur.waterStar, fsChart.period)}>{T(lang, NINE_STAR_NAME[cur.waterStar]?.zh || String(cur.waterStar), NINE_STAR_NAME[cur.waterStar]?.en || String(cur.waterStar))}</strong>
                    </span>
                    <span>
                      {T(lang, '運星', 'Base')} <strong>{T(lang, NINE_STAR_NAME[cur.baseStar]?.zh || String(cur.baseStar), NINE_STAR_NAME[cur.baseStar]?.en || String(cur.baseStar))}</strong>
                    </span>
                  </div>
                </div>
              )
            })()}

            {/* Sitting/Facing Axis, Detected Formations & Legend — anchored cleanly below the chart */}
            <div className="pt-1 space-y-2.5 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-[var(--text-secondary)] font-serif">
                  {T(lang, '坐', 'Sit ')} <strong className="text-[var(--text-primary)]">{fsChart.sitting}</strong>
                  <span className="mx-2 text-gold">➔</span>
                  {T(lang, '向', 'Face ')} <strong className="text-[var(--text-primary)]">{fsChart.facing}</strong>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {fsChart.analysis.shuangWang && (
                    <span className="px-2 py-0.5 rounded-full text-[11px] font-medium border border-emerald-700/25 dark:border-emerald-400/35 bg-emerald-700/10 dark:bg-emerald-400/15 text-emerald-800 dark:text-emerald-300">
                      {T(lang, '雙星到向 · 上格', 'Double Wang · Top')}
                    </span>
                  )}
                  {!fsChart.analysis.shuangWang && fsChart.analysis.wangShan && (
                    <span className="px-2 py-0.5 rounded-full text-[11px] font-medium border border-emerald-700/25 dark:border-emerald-400/35 bg-emerald-700/10 dark:bg-emerald-400/15 text-emerald-800 dark:text-emerald-300">
                      {T(lang, '旺山', 'Wang Shan')}
                    </span>
                  )}
                  {!fsChart.analysis.shuangWang && fsChart.analysis.wangXiang && (
                    <span className="px-2 py-0.5 rounded-full text-[11px] font-medium border border-emerald-700/25 dark:border-emerald-400/35 bg-emerald-700/10 dark:bg-emerald-400/15 text-emerald-800 dark:text-emerald-300">
                      {T(lang, '旺向', 'Wang Xiang')}
                    </span>
                  )}
                  {fsChart.analysis.shanShuiTong && (
                    <span className="px-2 py-0.5 rounded-full text-[11px] font-medium border border-rose-700/25 dark:border-rose-400/35 bg-rose-700/10 dark:bg-rose-400/15 text-rose-800 dark:text-rose-300">
                      {T(lang, '上山下水 · 凶', 'Reversed · Caution')}
                    </span>
                  )}
                  {fsChart.analysis.fuYin && (
                    <span className="px-2 py-0.5 rounded-full text-[11px] font-medium border border-orange-700/25 dark:border-orange-400/35 bg-orange-700/10 dark:bg-orange-400/15 text-orange-800 dark:text-orange-300">
                      {T(lang, '伏吟', 'Fu Yin')}
                    </span>
                  )}
                  {fsChart.analysis.fanYin && (
                    <span className="px-2 py-0.5 rounded-full text-[11px] font-medium border border-orange-700/25 dark:border-orange-400/35 bg-orange-700/10 dark:bg-orange-400/15 text-orange-800 dark:text-orange-300">
                      {T(lang, '反吟', 'Fan Yin')}
                    </span>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-[var(--text-muted)]">
                <span>{T(lang, '山星：人丁健康', 'M: Health')}</span>
                <span>{T(lang, '向星：財運事業', 'W: Wealth')}</span>
                <span className="text-emerald-700 dark:text-emerald-400">● {T(lang, '當令旺星', 'In-period')}</span>
                <span className="text-sky-700 dark:text-sky-400">● {T(lang, '未來生氣', 'Rising')}</span>
                <span className="text-rose-700 dark:text-rose-400">● {T(lang, '五黃', '5-Yellow')}</span>
                <span className="text-orange-700 dark:text-orange-400">● {T(lang, '二黑', '2-Black')}</span>
              </div>
            </div>
          </div>
        </div>
      ) : (
        /* Fallback: compass visual + LLM flying star summary */
        <div className="oriental-sanctuary-card p-5 sm:p-6 mb-5">
          <div className="space-y-4">
            {(() => {
              const DIRS = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'] as const
              const ZH: Record<string, string> = { N: '北', NE: '東北', E: '東', SE: '東南', S: '南', SW: '西南', W: '西', NW: '西北' }
              const highlight = DIRS.find(dir => facing.includes(ZH[dir] || dir)) || null
              return (
                <div className="flex justify-center">
                  <div className="relative w-36 h-36">
                    <div className="absolute inset-0 rounded-full border-2 border-gold/30 flex items-center justify-center">
                      <div className="text-gold/60 text-xs font-serif">{T(lang, '羅盤', 'Compass')}</div>
                    </div>
                    {DIRS.map((dir, i) => {
                      const angle = i * 45
                      const rad = (angle - 90) * Math.PI / 180
                      const r = 46
                      const x = 50 + r * Math.cos(rad)
                      const y = 50 + r * Math.sin(rad)
                      const isHl = dir === highlight
                      return (
                        <div key={dir} className={`absolute text-xs font-serif transform -translate-x-1/2 -translate-y-1/2 ${isHl ? 'text-gold font-bold text-sm' : 'text-[var(--text-muted)]'}`} style={{ left: `${x}%`, top: `${y}%` }}>
                          {ZH[dir]}
                        </div>
                      )
                    })}
                  </div>
                </div>
              )
            })()}
            {facing && <div className="text-center text-[var(--text-secondary)] text-sm font-serif">{facing}</div>}
            <div className="flex flex-wrap justify-center gap-3">
              {[
                { label: T(lang, '運期', 'Period'), value: d.flyingStar?.period },
                { label: T(lang, '山星', 'Mountain'), value: d.flyingStar?.mountainStar },
                { label: T(lang, '向星', 'Facing'), value: d.flyingStar?.waterStar },
              ].map(({ label, value }) => (
                <div key={label} className="rounded-lg border border-gold/15 bg-[var(--accent-bg)] px-3.5 py-2 text-center min-w-[72px]">
                  <div className="text-[var(--text-muted)] text-[11px] mb-0.5 whitespace-nowrap">{label}</div>
                  <div className="text-[var(--text-primary)] font-serif text-xs sm:text-sm font-medium whitespace-nowrap">{value || '—'}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ═══ ② OVERVIEW — overall, always visible ═══ */}
      {(() => {
        const content = d.sections?.overall
        const hasContent = typeof content === 'string' && content.trim().length > 0
        return (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.04 }}
            className={`pt-1 pb-4 transition-all duration-500 ${streaming && !hasContent ? 'blur-[6px] opacity-60 select-none' : ''}`}
          >
            <h3 className="font-serif text-base font-medium text-[var(--text-primary)] mb-2 flex items-center gap-2">
              <DivinationIcon type="fengshui" className="w-4 h-4 text-gold flex-shrink-0" />
              <span>{T(lang, '整體格局', 'Overall Layout')}</span>
            </h3>
            <div className="text-[var(--text-secondary)] text-[15px] leading-[1.72] ziwei-markdown break-words">
              {hasContent ? (
                <ReactMarkdown remarkPlugins={[remarkGfm]}>{content}</ReactMarkdown>
              ) : streaming ? (
                <p className="text-[var(--text-muted)] leading-relaxed">{T(lang, '此段正在由玄機大師撰寫，請稍候片刻…', 'Being composed by Master Xuanji…')}</p>
              ) : (
                <span className="text-[var(--text-muted)] text-sm">{T(lang, '暫無內容', 'No content')}</span>
              )}
            </div>
          </motion.div>
        )
      })()}

      {/* ═══ ③ ANALYSIS SECTIONS — Plan A 2-Column Editorial Matrix ═══ */}
      <EditorialSectionMatrix
        streaming={streaming}
        items={[
          { key: 'wealth', icon: <WealthIcon className="w-4 h-4 text-gold" />, title: T(lang, '財位分析', 'Wealth Position'), content: d.sections?.wealth },
          { key: 'health', icon: <HealthIcon className="w-4 h-4 text-gold" />, title: T(lang, '健康能量', 'Health Energy'), content: d.sections?.health },
          { key: 'relationships', icon: <MarriageIcon className="w-4 h-4 text-gold" />, title: T(lang, '人際感情', 'Relationships'), content: d.sections?.relationships },
        ]}
      />

      {/* ═══ ④ ROOMS + REMEDIES — compact editorial hairline drawers ═══ */}
      {((d.rooms && d.rooms.length > 0) || streaming) && (
        <SectionDrawer
          icon={<DivinationIcon type="fengshui" className="w-4 h-4 text-gold" />}
          title={T(lang, '各室能量', 'Room Energy')}
          trailing={streaming && (!d.rooms || d.rooms.length === 0) ? (
            <span className="inline-flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-gold/70 animate-pulse" />
              <span className="w-1.5 h-1.5 rounded-full bg-gold/70 animate-pulse [animation-delay:200ms]" />
              <span className="w-1.5 h-1.5 rounded-full bg-gold/70 animate-pulse [animation-delay:400ms]" />
            </span>
          ) : undefined}
        >
          <div className={`space-y-2.5 transition-all duration-700 ${streaming && (!d.rooms || d.rooms.length === 0) ? 'blur-[6px] opacity-60 select-none pointer-events-none' : ''}`}>
            {(d.rooms && d.rooms.length > 0 ? d.rooms : [
              { room: T(lang, '客廳', 'Living Room'), energy: '吉', suggestion: T(lang, '明堂聚氣，保持通風採光，宜置吉祥綠植以納旺氣。', 'Nurture light and airflow; place vibrant plants to welcome positive Qi.') },
              { room: T(lang, '主臥', 'Master Bedroom'), energy: '吉', suggestion: T(lang, '安神納福之所，床頭靠實牆，忌鏡子直衝，溫和燈光為佳。', 'Restful sanctuary; keep headboard against solid wall away from harsh mirrors.') },
              { room: T(lang, '書房/辦公', 'Study/Office'), energy: '次吉', suggestion: T(lang, '文昌吉位，書桌背有靠山，利專注思考與學業事業晉升。', 'Auspicious focus zone; position desk with solid support behind.') },
            ]).map((room, i) => (
              <div key={i} className="flex flex-col sm:flex-row sm:items-start gap-1.5 sm:gap-3.5 text-sm">
                <div className="flex items-center gap-2 w-28 flex-shrink-0">
                  <span className={`px-1.5 py-0.5 rounded border text-[11px] font-medium ${roomEnergyPill[room.energy] || 'border-gold/25 bg-gold/10 text-gold'}`}>
                    {room.energy}
                  </span>
                  <span className="text-[var(--text-primary)] font-medium">{room.room}</span>
                </div>
                <p className="text-[var(--text-secondary)] text-sm leading-relaxed flex-1">{room.suggestion}</p>
              </div>
            ))}
          </div>
        </SectionDrawer>
      )}

      {((d.remedies && d.remedies.length > 0) || streaming) && (
        <SectionDrawer
          icon={<SparkleIcon className="w-4 h-4 text-gold" />}
          title={T(lang, '化解方案', 'Remedies')}
          trailing={streaming && (!d.remedies || d.remedies.length === 0) ? (
            <span className="inline-flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-gold/70 animate-pulse" />
              <span className="w-1.5 h-1.5 rounded-full bg-gold/70 animate-pulse [animation-delay:200ms]" />
              <span className="w-1.5 h-1.5 rounded-full bg-gold/70 animate-pulse [animation-delay:400ms]" />
            </span>
          ) : undefined}
        >
          <div className={`space-y-2 transition-all duration-700 ${streaming && (!d.remedies || d.remedies.length === 0) ? 'blur-[6px] opacity-60 select-none pointer-events-none' : ''}`}>
            {(d.remedies && d.remedies.length > 0 ? d.remedies : [
              { issue: T(lang, '氣場流通沖煞', 'Qi Circulation'), solution: T(lang, '增設隔斷或屏風阻隔，緩解直沖之氣', 'Introduce a screen or partition to gently disperse direct Qi currents') },
              { issue: T(lang, '角落光線偏弱', 'Dim Corner Energy'), solution: T(lang, '增設暖色柔光地燈或五行水晶調和能量', 'Place a warm accent light or crystal to revitalize ambient energy') },
            ]).map((r, i) => (
              <div key={i} className="text-sm leading-relaxed">
                <span className="text-[var(--text-primary)] font-medium">{r.issue}{T(lang, '：', ': ')}</span>
                <span className="text-[var(--text-secondary)]">{r.solution}</span>
              </div>
            ))}
          </div>
        </SectionDrawer>
      )}

      {/* ═══ ⑤ FOOTER — advice + QA ═══ */}
      <StreamingKeyAdvice
        title={T(lang, '核心建議', 'Key Advice')}
        icon={<SparkleIcon className="w-4 h-4 text-gold" />}
        items={d.keyAdvice}
        streaming={streaming}
        delay={0.08}
      />

      {!streaming && <XuanjiChatCard readingResult={rawResult || ''} readingType="fengshui" readingId={readingId} isShared={isShared} chatMessages={chatMessages} delay={0.12} />}
    </div>
  )
}
