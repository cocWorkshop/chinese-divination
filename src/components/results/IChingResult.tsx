'use client'

import { motion } from 'framer-motion'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { useLang } from '../LanguageContext'
import XuanjiChatCard from './XuanjiChatCard'
import EditorialSectionMatrix from './EditorialSectionMatrix'
import StreamingKeyAdvice from './StreamingKeyAdvice'
import { DivinationIcon, RefreshIcon, NoticeIcon, KeyPredictionIcon, SparkleIcon } from '@/components/DivinationIcons'
import type { DivinationResultProps, IChingData } from '@/types/divination'
import { T } from '@/lib/i18n'

const yaoNamesZh = ['初爻', '二爻', '三爻', '四爻', '五爻', '上爻']
const lineValueLabel: Record<number, { zh: string; en: string }> = {
  6: { zh: '老陰 ✕', en: 'Old Yin ✕' },
  7: { zh: '少陽', en: 'Young Yang' },
  8: { zh: '少陰', en: 'Young Yin' },
  9: { zh: '老陽 ✕', en: 'Old Yang ✕' },
}

interface MiniHexProps {
  hex: NonNullable<IChingData['hexagram']>
  changing?: number[]
  highlightPositions?: number[]
  label?: string
  lang: string
}

function MiniHex({ hex, changing, highlightPositions, label, lang }: MiniHexProps) {
  const lines = hex.lines || []
  const changingSet = new Set(changing || [])
  const highlightSet = new Set(highlightPositions || [])
  return (
    <div className="flex-1 rounded-xl p-4 border border-gold/15 bg-[var(--accent-bg)] text-center">
      <div className="text-[var(--text-muted)] text-xs mb-1">
        {label ? `${label} · ` : ''}{T(lang, `第 ${hex.number} 卦`, `#${hex.number}`)}
      </div>
      <h4 className="text-[var(--text-primary)] font-serif text-xl font-semibold leading-tight">{hex.name}</h4>
      {hex.chineseName && hex.chineseName !== hex.name && (
        <div className="text-[var(--text-muted)] text-xs mt-0.5">{hex.chineseName}</div>
      )}
      <div className="flex flex-col items-center gap-2 max-w-[165px] mx-auto my-4">
        {[...lines].reverse().map((line, ri) => {
          const position = lines.length - ri
          const isChanging = changingSet.has(position)
          const isHighlighted = isChanging || highlightSet.has(position)
          const barStyle = {
            backgroundColor: isHighlighted ? 'var(--gold)' : 'var(--text-primary)',
            opacity: isHighlighted ? 1 : 0.78,
          }
          return (
            <div
              key={ri}
              className={`w-full flex items-center gap-1.5 px-1.5 py-0.5 rounded-md ${isHighlighted ? 'bg-gold/15' : ''}`}
            >
              {line === 1 ? (
                <div className="flex-1 h-2.5 rounded-[3px]" style={barStyle} />
              ) : (
                <div className="flex-1 flex gap-3">
                  <div className="flex-1 h-2.5 rounded-[3px]" style={barStyle} />
                  <div className="flex-1 h-2.5 rounded-[3px]" style={barStyle} />
                </div>
              )}
              {isChanging ? (
                <span className="text-gold text-[11px] font-bold flex-shrink-0 w-3 text-center">✕</span>
              ) : (
                <span className="w-3 flex-shrink-0" />
              )}
            </div>
          )
        })}
      </div>
      <div className="flex justify-center gap-4 pt-2.5 border-t border-gold/10 text-xs">
        {[
          { t: hex.upperTrigram, role: T(lang, '上卦', 'Upper') },
          { t: hex.lowerTrigram, role: T(lang, '下卦', 'Lower') },
        ].map((item, i) => item.t && (
          <div key={i} className="inline-flex items-center gap-1 text-[var(--text-secondary)]">
            <span className="text-base text-gold">{item.t.symbol}</span>
            <span>{item.t.name}</span>
            <span className="text-[var(--text-muted)] text-[11px]">({item.role})</span>
          </div>
        ))}
      </div>
    </div>
  )
}

export default function IChingResult({ data, rawResult, isShared, readingId, chatMessages, streaming }: DivinationResultProps) {
  const { lang } = useLang()
  const d = data as unknown as IChingData

  // Authentic changing-line bridge label derived directly from changingLineNumbers & lineValues
  const changingNums = d.changingLineNumbers || []
  const bridgeLabel = changingNums.length === 1
    ? (() => {
        const idx = changingNums[0] - 1
        const lv = d.lineValues?.[idx]
        const yao = T(lang, yaoNamesZh[idx] ?? `第${changingNums[0]}爻`, `Line ${changingNums[0]}`)
        const lvTxt = lv ? T(lang, lineValueLabel[lv]?.zh || '', lineValueLabel[lv]?.en || '') : ''
        return lvTxt ? `${yao} · ${lvTxt}` : `${yao}${T(lang, '動', '')}`
      })()
    : changingNums.length > 1
    ? T(lang, `${changingNums.length} 爻發動`, `${changingNums.length} Changing`)
    : ''

  return (
    <div className="space-y-2">
      {/* ═══ ① CHART — Unified Oriental Sanctuary Chart Card: Original → Bridge → Variant + 卦辭/象辭 Below ═══ */}
      <div className="oriental-sanctuary-card p-5 sm:p-6 mb-5">
        <div className="space-y-5">
          {d.variant && d.hexagram ? (
            <div className="flex flex-col sm:flex-row items-stretch gap-4">
              <MiniHex
                hex={d.hexagram}
                changing={d.changingLineNumbers}
                label={T(lang, '本卦', 'Original')}
                lang={lang}
              />
              <div className="flex sm:flex-col items-center justify-center gap-1 flex-shrink-0 px-1">
                {bridgeLabel && (
                  <span className="text-[11px] px-2 py-0.5 rounded-full border border-gold/30 bg-gold/10 text-gold font-serif whitespace-nowrap">
                    {bridgeLabel}
                  </span>
                )}
                <span className="text-base font-bold text-gold hidden sm:inline" aria-hidden="true">→</span>
                <span className="text-base font-bold text-gold sm:hidden" aria-hidden="true">↓</span>
              </div>
              <MiniHex hex={d.variant} highlightPositions={d.changingLineNumbers} label={T(lang, '之卦', 'Variant')} lang={lang} />
            </div>
          ) : d.hexagram ? (
            <div className="max-w-xs mx-auto">
              <MiniHex hex={d.hexagram} changing={d.changingLineNumbers} lang={lang} />
            </div>
          ) : null}

          {/* 卦辭 + 象辭 (Clean footer below hexagram) */}
          {(d.judgment || d.image) && (
            <div className="pt-2 grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              {d.judgment && (
                <div>
                  <h4 className="text-gold font-serif text-xs font-medium mb-1">{T(lang, '卦辭', 'Judgment')}</h4>
                  <p className="text-[var(--text-secondary)] text-sm leading-relaxed">{d.judgment}</p>
                </div>
              )}
              {d.image && (
                <div>
                  <h4 className="text-gold font-serif text-xs font-medium mb-1">{T(lang, '象辭', 'Image')}</h4>
                  <p className="text-[var(--text-secondary)] text-sm leading-relaxed">{d.image}</p>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* ═══ ② OVERVIEW — interpretation, always visible ═══ */}
      {(() => {
        const hasContent = typeof d.interpretation === 'string' && d.interpretation.trim().length > 0
        return (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.04 }}
            className={`pt-1 pb-4 transition-all duration-500 ${streaming && !hasContent ? 'blur-[6px] opacity-60 select-none' : ''}`}
          >
            <h3 className="font-serif text-base font-medium text-[var(--text-primary)] mb-2 flex items-center gap-2">
              <DivinationIcon type="iching" className="w-4 h-4 text-gold" />
              <span>{T(lang, '卦象解讀', 'Interpretation')}</span>
            </h3>
            <div className="text-[var(--text-secondary)] text-[15px] leading-[1.72] ziwei-markdown break-words">
              {hasContent ? (
                <ReactMarkdown remarkPlugins={[remarkGfm]}>{d.interpretation}</ReactMarkdown>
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
          ...(d.changingLines && d.changingLines.length > 0
            ? [{
                key: 'changingLines',
                icon: <SparkleIcon className="w-4 h-4 text-gold" />,
                title: T(lang, '變爻', 'Changing Lines'),
                node: (
                  <div className="space-y-2.5">
                    {d.changingLines.map((cl, i) => {
                      const idx = (cl.position ?? 1) - 1
                      const lv = d.lineValues?.[idx]
                      const labelZh = lv ? lineValueLabel[lv]?.zh : ''
                      const labelEn = lv ? lineValueLabel[lv]?.en : ''
                      return (
                        <div key={i}>
                          <div className="flex items-center gap-2 mb-0.5">
                            <span className="text-gold text-xs font-serif font-medium">{T(lang, yaoNamesZh[idx] ?? `第${cl.position}爻`, `Line ${cl.position}`)}</span>
                            {lv && <span className="text-amber-700 dark:text-amber-300 text-xs">({T(lang, labelZh, labelEn)})</span>}
                          </div>
                          <p className="text-[var(--text-secondary)] text-[14px] leading-[1.7]">{cl.text}</p>
                        </div>
                      )
                    })}
                  </div>
                ),
              }]
            : []),
          ...(d.variant && d.variantInsight
            ? [{
                key: 'variantInsight',
                icon: <RefreshIcon className="w-4 h-4 text-gold" />,
                title: T(lang, '之卦走向', 'Variant Direction'),
                content: d.variantInsight,
              }]
            : []),
          ...(d.advice || streaming
            ? [{
                key: 'advice',
                icon: <NoticeIcon className="w-4 h-4 text-gold" />,
                title: T(lang, '指導建議', 'Guidance'),
                content: d.advice,
              }]
            : []),
        ]}
      />

      {/* ═══ ④ FOOTER — key points + QA ═══ */}
      <StreamingKeyAdvice
        title={T(lang, '要點', 'Key Points')}
        icon={<KeyPredictionIcon className="w-4 h-4 text-gold" />}
        items={d.keyPoints}
        streaming={streaming}
        delay={0.1}
      />

      {!streaming && <XuanjiChatCard readingResult={rawResult || ''} readingType="iching" readingId={readingId} isShared={isShared} chatMessages={chatMessages} delay={0.12} />}
    </div>
  )
}
