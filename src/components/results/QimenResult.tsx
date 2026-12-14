'use client'

import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { useLang } from '../LanguageContext'
import XuanjiChatCard from './XuanjiChatCard'
import EditorialSectionMatrix from './EditorialSectionMatrix'
import StreamingKeyAdvice from './StreamingKeyAdvice'
import {
  QIMEN_DOOR_PILL,
  QIMEN_DOOR_TEXT,
  QIMEN_DIVINITY_TEXT,
} from './resultTheme'
import type { DivinationResultProps, QimenData, QimenPalace } from '@/types/divination'
import { T } from '@/lib/i18n'
import {
  QiMenIcon,
  KeyPredictionIcon,
  SparkleIcon,
  SunMoonIcon,
} from '@/components/DivinationIcons'

const LUOSHU_NUMERAL: Record<number, string> = {
  1: '一', 2: '二', 3: '三', 4: '四', 5: '五', 6: '六', 7: '七', 8: '八', 9: '九',
}
const PALACE_TRIGRAM: Record<number, string> = {
  1: '☵', 2: '☷', 3: '☳', 4: '☴', 5: '✦', 6: '☰', 7: '☱', 8: '☶', 9: '☲',
}

function palaceMatchesRef(palace: QimenPalace, ref?: string | null): boolean {
  if (!ref) return false
  const clean = ref.trim()
  if (!clean) return false
  const shortName = palace.name.replace(/宮|宫/g, '')
  return clean.includes(palace.name) || (shortName.length > 0 && clean.includes(shortName)) || (palace.direction.length > 0 && clean.includes(palace.direction))
}

function adaptPaipanData(data: Record<string, unknown>): Record<string, unknown> {
  if (!data.paipanOnly || !(data.qimenChart || data.qimen)) return data
  const qData = (data.qimenChart || data.qimen) as Record<string, unknown>
  return { qimenChart: qData, paipanOnly: true, sections: { situation: '（只排盤模式，不含解盤）' } }
}

export default function QimenResult({ data, isShared, rawResult, readingId, chatMessages, streaming }: DivinationResultProps) {
  const { lang } = useLang()
  const d = adaptPaipanData(data) as unknown as QimenData
  const chart = d.qimenChart
  const hasProgrammaticData = !!chart?.palaces?.length
  const [selectedPalace, setSelectedPalace] = useState<QimenPalace | null>(() => {
    if (!chart?.palaces?.length) return null
    const inquiryMatch = chart.palaces.find(p => palaceMatchesRef(p, d.palace?.inquiry) || palaceMatchesRef(p, chart.zhiFuPalace))
    return inquiryMatch || chart.palaces.find(p => p.number === 4) || null
  })

  return (
    <div className="space-y-2">
      {/* ═══ ① CHART — Unified Oriental Sanctuary Chart Card: Vivid 3x3 Luoshu Grid First, Inspector & Metadata Footer Below ═══ */}
      <div className="oriental-sanctuary-card p-5 sm:p-6 mb-5">
        <div className="space-y-5">
          {/* Vivid 3×3 Spatial Luoshu Palace Grid */}
          {hasProgrammaticData && chart.grid ? (
            <div className="grid grid-cols-3 rounded-xl overflow-hidden border border-[var(--card-border)] bg-gold/15 gap-[1px]">
              {chart.grid.map((row, ri) =>
                row.map((palace, ci) => {
                  if (!palace) return <div key={`${ri}-${ci}`} className="bg-[var(--bg-surface)] p-3 min-h-[118px]" />
                  const isCenter = palace.number === 5
                  const isSelected = selectedPalace?.number === palace.number
                  const isVoid = Boolean(chart.voidPalaces?.some(vp => palaceMatchesRef(palace, vp)))
                  const isHorse = palaceMatchesRef(palace, chart.horsePalace)
                  const isInquiry = palaceMatchesRef(palace, d.palace?.inquiry)
                  const isOutcome = !isInquiry && palaceMatchesRef(palace, d.palace?.outcome)

                  if (isCenter) {
                    return (
                      <button
                        key={`${ri}-${ci}`}
                        type="button"
                        onClick={() => setSelectedPalace(isSelected ? null : palace)}
                        className={`relative p-3 sm:p-4 min-h-[118px] flex flex-col items-center justify-center text-center cursor-pointer overflow-hidden transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-gold/80 ${
                          isSelected ? 'bg-gold/15 ring-1 ring-inset ring-gold' : 'bg-[var(--bg-primary)] hover:bg-gold/5'
                        }`}
                      >
                        <svg className="absolute inset-0 w-full h-full pointer-events-none opacity-60" viewBox="0 0 120 120" aria-hidden="true">
                          <circle cx="60" cy="60" r="42" fill="none" stroke="var(--card-border)" strokeWidth="0.9" strokeDasharray="2 3" />
                          <line x1="60" y1="12" x2="60" y2="108" stroke="var(--card-border)" strokeWidth="0.7" opacity="0.55" />
                          <line x1="12" y1="60" x2="108" y2="60" stroke="var(--card-border)" strokeWidth="0.7" opacity="0.55" />
                        </svg>
                        <div className="relative z-10 space-y-1">
                          <div className="text-[11px] text-[var(--text-muted)]">{palace.name}</div>
                          {chart.roundLabel && (
                            <div className="font-serif text-sm sm:text-base font-semibold text-gold">{chart.roundLabel}</div>
                          )}
                          {palace.star && (
                            <div className="text-[11px] text-[var(--text-secondary)]">{palace.star}</div>
                          )}
                        </div>
                      </button>
                    )
                  }

                  const doorPill = QIMEN_DOOR_PILL[palace.door] || 'border-gold/25 bg-gold/10 text-gold'

                  return (
                    <button
                      key={`${ri}-${ci}`}
                      type="button"
                      onClick={() => setSelectedPalace(isSelected ? null : palace)}
                      className={`relative p-2.5 sm:p-3.5 text-left min-h-[118px] flex flex-col justify-between cursor-pointer overflow-hidden transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-gold/80 ${
                        isSelected ? 'bg-gold/15 ring-1 ring-inset ring-gold' : 'bg-[var(--bg-surface)] hover:bg-gold/5'
                      }`}
                    >
                      {/* Classical Luoshu numeral watermark */}
                      <span
                        className="font-serif absolute right-2 bottom-0.5 text-4xl font-bold pointer-events-none select-none opacity-[0.06] text-gold"
                        aria-hidden="true"
                      >
                        {LUOSHU_NUMERAL[palace.number] || palace.number}
                      </span>

                      {/* Top: Trigram + Direction + Real Role/Void/Horse badges */}
                      <div className="relative z-10 flex items-center justify-between gap-1 text-[10px] sm:text-[11px]">
                        <span className="text-[var(--text-muted)] truncate">
                          <span className="text-gold mr-1">{PALACE_TRIGRAM[palace.number] || ''}</span>
                          {palace.direction}
                        </span>
                        <div className="flex items-center gap-1 flex-shrink-0">
                          {isInquiry && (
                            <span className="px-1.5 rounded text-[10px] font-medium bg-[#2d1f0e] text-[#faf8f0] dark:bg-[#d4a853] dark:text-[#181105]">
                              {T(lang, '問事', 'Q')}
                            </span>
                          )}
                          {isOutcome && (
                            <span className="px-1.5 rounded text-[10px] font-medium border border-gold/40 bg-gold/15 text-gold">
                              {T(lang, '結果', 'Out')}
                            </span>
                          )}
                          {isVoid && (
                            <span className="px-1 rounded text-[10px] border border-rose-700/25 dark:border-rose-400/30 bg-rose-700/10 dark:bg-rose-400/15 text-rose-800 dark:text-rose-300" title={T(lang, '旬空', 'Void')}>
                              ○{T(lang, '空', 'V')}
                            </span>
                          )}
                          {isHorse && (
                            <span className="px-1 rounded text-[10px] border border-sky-700/25 dark:border-sky-400/30 bg-sky-700/10 dark:bg-sky-400/15 text-sky-800 dark:text-sky-300" title={T(lang, '驛馬', 'Horse')}>
                              {T(lang, '馬', 'H')}
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Middle: Left = Divinity / Colored Door Plate / Star | Right = Classical Stacked Heaven & Earth Stems */}
                      <div className="relative z-10 flex items-center justify-between gap-2 my-1.5">
                        <div className="space-y-0.5 min-w-0">
                          {palace.divinity && (
                            <div className={`text-[11px] font-medium ${QIMEN_DIVINITY_TEXT[palace.divinity] || 'text-[var(--text-secondary)]'}`}>
                              {palace.divinity}
                            </div>
                          )}
                          {palace.door && (
                            <div>
                              <span className={`inline-block px-2 py-0.5 rounded-md border font-serif text-xs sm:text-sm font-semibold ${doorPill}`}>
                                {palace.door}
                              </span>
                            </div>
                          )}
                          {palace.star && (
                            <div className="text-[11px] text-[var(--text-muted)]">{palace.star}</div>
                          )}
                        </div>

                        {(palace.heavenStem || palace.earthStem) && (
                          <div className="flex flex-col items-center justify-center pl-2 border-l border-gold/15 text-center flex-shrink-0">
                            <span className="font-serif text-sm sm:text-base font-bold text-gold leading-tight" title={T(lang, '天盤干', 'Heaven Stem')}>
                              {palace.heavenStem || '—'}
                            </span>
                            <span className="text-[9px] text-[var(--text-muted)] leading-none my-0.5">
                              {T(lang, '天/地', 'H/E')}
                            </span>
                            <span className="font-serif text-xs sm:text-sm font-medium text-[var(--text-secondary)] leading-tight" title={T(lang, '地盤干', 'Earth Stem')}>
                              {palace.earthStem || '—'}
                            </span>
                          </div>
                        )}
                      </div>

                      {/* Bottom: Palace Name */}
                      <div className="relative z-10 text-[10px] sm:text-[11px] text-[var(--text-muted)]">
                        {palace.name}
                      </div>
                    </button>
                  )
                })
              )}
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 text-center text-xs">
              {[
                { label: T(lang, '問事宮', 'Inquiry'), value: d.palace?.inquiry },
                { label: T(lang, '結果宮', 'Outcome'), value: d.palace?.outcome },
                { label: T(lang, '值符神', 'Divinity'), value: d.palace?.god },
                { label: T(lang, '值符星', 'Star'), value: d.palace?.star },
                { label: T(lang, '當值門', 'Door'), value: d.palace?.door },
              ].map(({ label, value }) => (
                <div key={label} className="rounded-lg border border-gold/15 bg-[var(--accent-bg)] p-2.5">
                  <div className="text-[var(--text-muted)] text-[11px] mb-0.5">{label}</div>
                  <div className="text-[var(--text-primary)] font-serif font-medium">{value || '—'}</div>
                </div>
              ))}
            </div>
          )}

          {/* Selected Palace Structured 4-Cell Inspector (100% Real Data, Zero In-Chart Master Buttons) */}
          <AnimatePresence>
            {selectedPalace && (() => {
              const matchedPatterns = (chart?.patterns || []).filter(p => palaceMatchesRef(selectedPalace, p.palace))
              return (
                <motion.div
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  className="p-4 rounded-xl border border-gold/20 bg-[var(--accent-bg)] space-y-3 text-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <h4 className="font-serif text-sm font-semibold text-[var(--text-primary)]">
                      {PALACE_TRIGRAM[selectedPalace.number] || ''} {selectedPalace.name} · {selectedPalace.direction}
                    </h4>
                    <button
                      type="button"
                      onClick={() => setSelectedPalace(null)}
                      className="text-xs text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer px-1.5 py-0.5 rounded"
                    >
                      {T(lang, '收起', 'Close')}
                    </button>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center">
                    <div className="rounded-lg border border-gold/15 bg-[var(--bg-surface)] p-2">
                      <div className="text-[var(--text-muted)] text-[11px] mb-0.5">{T(lang, '八神', 'Divinity')}</div>
                      <div className={`font-serif text-sm font-medium ${QIMEN_DIVINITY_TEXT[selectedPalace.divinity] || 'text-[var(--text-primary)]'}`}>
                        {selectedPalace.divinity || '—'}
                      </div>
                    </div>
                    <div className="rounded-lg border border-gold/15 bg-[var(--bg-surface)] p-2">
                      <div className="text-[var(--text-muted)] text-[11px] mb-0.5">{T(lang, '八門', 'Door')}</div>
                      <div className={`font-serif text-sm font-semibold ${QIMEN_DOOR_TEXT[selectedPalace.door] || 'text-gold'}`}>
                        {selectedPalace.door || '—'}
                      </div>
                    </div>
                    <div className="rounded-lg border border-gold/15 bg-[var(--bg-surface)] p-2">
                      <div className="text-[var(--text-muted)] text-[11px] mb-0.5">{T(lang, '九星', 'Star')}</div>
                      <div className="font-serif text-sm font-medium text-[var(--text-primary)]">
                        {selectedPalace.star || '—'}
                      </div>
                    </div>
                    <div className="rounded-lg border border-gold/15 bg-[var(--bg-surface)] p-2">
                      <div className="text-[var(--text-muted)] text-[11px] mb-0.5">{T(lang, '天干', 'Stems')}</div>
                      <div className="font-serif text-sm">
                        <span className="text-gold font-semibold">{T(lang, '天', 'H')}{selectedPalace.heavenStem || '—'}</span>
                        {' '}
                        <span className="text-[var(--text-secondary)]">{T(lang, '地', 'E')}{selectedPalace.earthStem || '—'}</span>
                      </div>
                    </div>
                  </div>
                  {matchedPatterns.length > 0 && (
                    <div className="pt-2 border-t border-gold/10 space-y-1">
                      {matchedPatterns.map((mp, idx) => (
                        <div key={idx} className="text-[var(--text-secondary)] leading-relaxed">
                          <span className="font-medium text-gold">{mp.name}：</span>
                          {mp.description}
                        </div>
                      ))}
                    </div>
                  )}
                </motion.div>
              )
            })()}
          </AnimatePresence>

          {/* Chart Metadata & Formation Footer — anchored cleanly below the 3×3 grid */}
          {hasProgrammaticData && (
            <div className="pt-2 space-y-3.5 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap gap-x-4 gap-y-1 text-[var(--text-muted)]">
                  {(chart.voidBranches?.length || chart.voidPalaces?.length) ? (
                    <span>
                      {T(lang, '旬空：', 'Void: ')}
                      <span className="text-[var(--text-secondary)]">
                        {chart.voidBranches?.join('') || '—'}
                        {chart.voidPalaces?.length ? `（${chart.voidPalaces.join('、')}）` : ''}
                      </span>
                    </span>
                  ) : null}
                  {chart.horseBranch && (
                    <span>
                      {T(lang, '驛馬：', 'Horse: ')}
                      <span className="text-[var(--text-secondary)]">
                        {chart.horseBranch}{chart.horsePalace ? `（${chart.horsePalace}）` : ''}
                      </span>
                    </span>
                  )}
                </div>

                {chart.patterns && chart.patterns.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {chart.patterns.map((p, i) => (
                      <span
                        key={i}
                        title={p.description}
                        className={`px-2 py-0.5 rounded-md border text-[11px] font-medium cursor-default ${
                          p.type === 'auspicious'
                            ? 'border-emerald-700/25 dark:border-emerald-400/30 bg-emerald-700/10 dark:bg-emerald-400/10 text-emerald-800 dark:text-emerald-300'
                            : p.type === 'inauspicious'
                            ? 'border-rose-700/25 dark:border-rose-400/30 bg-rose-700/10 dark:bg-rose-400/10 text-rose-800 dark:text-rose-300'
                            : 'border-amber-700/25 dark:border-amber-400/30 bg-amber-700/10 dark:bg-amber-400/10 text-amber-800 dark:text-amber-300'
                        }`}
                      >
                        {p.name}{p.palace ? <span className="opacity-75 ml-1">@{p.palace}</span> : null}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 text-center">
                {[
                  { label: T(lang, '問事宮', 'Inquiry'), value: d.palace?.inquiry },
                  { label: T(lang, '結果宮', 'Outcome'), value: d.palace?.outcome },
                  { label: T(lang, '值符', 'Duty Star'), value: chart.zhiFu },
                  { label: T(lang, '值使', 'Duty Door'), value: chart.zhiShi },
                  { label: T(lang, '當值門', 'Door'), value: d.palace?.door },
                ].map(({ label, value }) => (
                  <div key={label}>
                    <div className="text-[var(--text-muted)] text-[11px] mb-0.5">{label}</div>
                    <div className="text-[var(--text-primary)] font-serif font-medium">{value || '—'}</div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* ═══ ② OVERVIEW — situation, always visible ═══ */}
      {(() => {
        const content = d.sections?.situation
        const hasContent = typeof content === 'string' && content.trim().length > 0
        return (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.04 }}
            className={`pt-1 pb-4 transition-all duration-500 ${streaming && !hasContent ? 'blur-[6px] opacity-60 select-none' : ''}`}
          >
            <h3 className="font-serif text-base font-medium text-[var(--text-primary)] mb-2 flex items-center gap-2">
              <span className="text-gold"><QiMenIcon size={17} /></span>
              <span>{T(lang, '當前局勢', 'Current Situation')}</span>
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
          { key: 'trend', icon: <KeyPredictionIcon size={16} className="text-gold" />, title: T(lang, '事態走向', 'Trend'), content: d.sections?.trend },
          { key: 'timing', icon: <SunMoonIcon size={16} isDark={true} color="var(--gold)" />, title: T(lang, '最佳時機', 'Best Timing'), content: d.sections?.timing },
          { key: 'strategy', icon: <SparkleIcon size={16} className="text-gold" />, title: T(lang, '行動策略', 'Strategy'), content: d.sections?.strategy },
        ]}
      />

      {/* ═══ ④ FOOTER — advice (Auspicious Time & Direction moved to title PersonInfoHeader) + QA ═══ */}
      <StreamingKeyAdvice
        title={T(lang, '核心建議', 'Key Advice')}
        icon={<SparkleIcon size={16} className="text-gold" />}
        items={d.keyAdvice}
        streaming={streaming}
        delay={0.08}
      />

      {!streaming && <XuanjiChatCard readingResult={rawResult || ''} readingType="qimen" readingId={readingId} isShared={isShared} chatMessages={chatMessages} delay={0.12} />}
    </div>
  )
}
