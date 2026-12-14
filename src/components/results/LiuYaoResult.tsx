'use client'

import { motion } from 'framer-motion'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { useLang } from '../LanguageContext'
import XuanjiChatCard from './XuanjiChatCard'
import EditorialSectionMatrix from './EditorialSectionMatrix'
import StreamingKeyAdvice from './StreamingKeyAdvice'
import { ELEMENT_TEXT, SIX_RELATIVE_TEXT } from './resultTheme'
import type { DivinationResultProps, LiuYaoData, HexagramData } from '@/types/divination'
import { T } from '@/lib/i18n'
import {
  FamilyIcon,
  KeyPredictionIcon,
  RefreshIcon,
  ScrollIcon,
  SparkleIcon,
} from '@/components/DivinationIcons'

function HexagramVisual({
  hex,
  label,
  showDetails,
  showShiYing = true,
  highlightPositions,
  lang,
}: {
  hex: HexagramData
  label?: string
  showDetails?: boolean
  showShiYing?: boolean
  highlightPositions?: Set<number>
  lang: string
}) {
  return (
    <div className="flex-1 min-w-0">
      <div className="flex items-baseline justify-between gap-2 mb-3">
        <h3 className="text-[var(--text-primary)] font-serif text-lg font-semibold">
          {label ? `${label} · ` : ''}{hex.fullName}
        </h3>
        {hex.palace && (
          <span className="text-[var(--text-muted)] text-xs flex-shrink-0">
            {hex.palace}{T(lang, '宮', ' Palace')}{hex.palaceElement ? ` · ${hex.palaceElement}` : ''}
          </span>
        )}
      </div>

      {/* Lines — displayed top to bottom (上爻 -> 初爻) */}
      <div className="space-y-1.5 my-3">
        {[...hex.lines].reverse().map((line, ri) => {
          const isChanging = Boolean(line.isChanging)
          const isHighlighted = isChanging || Boolean(highlightPositions?.has(line.position))
          const barStyle = {
            backgroundColor: isHighlighted ? 'var(--gold)' : 'var(--text-primary)',
            opacity: isHighlighted ? 1 : 0.78,
          }
          return (
            <div
              key={ri}
              className={`flex items-center gap-2.5 px-2 py-1 rounded-lg border transition-colors ${
                isHighlighted ? 'bg-gold/10 border-gold/30' : 'border-transparent'
              }`}
            >
              {showDetails && (
                <span className={`text-xs w-9 text-right flex-shrink-0 font-medium ${SIX_RELATIVE_TEXT[line.sixRelative] || 'text-[var(--text-muted)]'}`}>
                  {line.sixRelative}
                </span>
              )}
              <div className="flex items-center gap-1.5 flex-1 min-w-0 justify-center">
                {line.isYang ? (
                  <div className="flex-1 h-2.5 rounded-[3px]" style={barStyle} />
                ) : (
                  <div className="flex-1 flex items-center gap-3">
                    <div className="flex-1 h-2.5 rounded-[3px]" style={barStyle} />
                    <div className="flex-1 h-2.5 rounded-[3px]" style={barStyle} />
                  </div>
                )}
                <span className={`w-3.5 text-center text-xs font-bold flex-shrink-0 ${isChanging ? 'text-gold' : 'opacity-0'}`} aria-hidden={!isChanging}>
                  ✕
                </span>
              </div>
              {showDetails && (
                <span className={`text-xs ${showShiYing ? 'w-20' : 'w-11'} flex items-center justify-end gap-1 flex-shrink-0 ${ELEMENT_TEXT[line.element] || 'text-[var(--text-muted)]'}`}>
                  <span>{line.branch}{line.element}</span>
                  {showShiYing && line.isShiYao && (
                    <span className="inline-flex items-center justify-center w-4 h-4 rounded text-[10px] font-bold bg-[#2d1f0e] text-[#faf8f0] dark:bg-[#d4a853] dark:text-[#181105]">
                      {T(lang, '世', 'S')}
                    </span>
                  )}
                  {showShiYing && line.isYingYao && (
                    <span className="inline-flex items-center justify-center w-4 h-4 rounded text-[10px] font-medium border border-gold/35 bg-gold/10 text-gold">
                      {T(lang, '應', 'O')}
                    </span>
                  )}
                  {showShiYing && isChanging && (
                    <span className="inline-flex items-center justify-center w-4 h-4 rounded text-[10px] font-bold border border-rose-700/30 dark:border-rose-400/35 bg-rose-700/10 dark:bg-rose-400/15 text-rose-800 dark:text-rose-300">
                      {T(lang, '動', 'C')}
                    </span>
                  )}
                </span>
              )}
            </div>
          )
        })}
      </div>

      {hex.upperTrigram && hex.lowerTrigram && (
        <div className="flex justify-center gap-5 mt-3 pt-2.5 border-t border-gold/10 text-xs">
          {[
            { t: hex.upperTrigram, label: T(lang, '上卦', 'Upper') },
            { t: hex.lowerTrigram, label: T(lang, '下卦', 'Lower') },
          ].map((item, i) => (
            <div key={i} className="inline-flex items-center gap-1.5">
              <span className="text-base text-gold">{item.t.symbol}</span>
              <span className="text-[var(--text-primary)] font-serif">{item.t.name}({item.t.nature})</span>
              <span className="text-[var(--text-muted)]">{item.label}·{item.t.element}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

export default function LiuYaoResult({ data, rawResult, isShared, readingId, chatMessages, streaming }: DivinationResultProps) {
  const { lang } = useLang()
  const d = data as unknown as LiuYaoData

  const analysisSections = [
    { icon: <FamilyIcon size={16} />, label: T(lang, '六親分析', 'Six Relatives'), content: d.sixRelativeAnalysis },
    { icon: <KeyPredictionIcon size={16} />, label: T(lang, '世應分析', 'Shi-Ying'), content: d.shiYingAnalysis },
    ...(d.changingAnalysis ? [{ icon: <RefreshIcon size={16} />, label: T(lang, '變卦分析', 'Changing'), content: d.changingAnalysis }] : []),
  ]

  // Compute authentic changing-line bridge directly from real original & changed hexagram lines
  const changingPairs = (d.originalHexagram?.lines || [])
    .filter(l => l.isChanging)
    .map(origLine => {
      const chgLine = d.changedHexagram?.lines?.find(cl => cl.position === origLine.position)
      return { origLine, chgLine }
    })

  return (
    <div className="space-y-2">
      {/* ═══ ① CHART — Unified Oriental Sanctuary Chart Card: Original → Bridge → Changed + Classical Texts Below ═══ */}
      <div className="oriental-sanctuary-card p-5 sm:p-6 mb-5">
        <div className="space-y-5">
          {d.changedHexagram && d.originalHexagram ? (
            <div className="flex flex-col md:flex-row items-stretch gap-5">
              <HexagramVisual hex={d.originalHexagram} label={T(lang, '本卦', 'Original')} showDetails lang={lang} />

              {/* Real Changing-Line Bridge */}
              <div className="flex md:flex-col items-center justify-center gap-1.5 py-2 md:py-0 md:px-2 flex-shrink-0">
                {changingPairs.length > 0 && (
                  <span className="text-[11px] px-2 py-0.5 rounded-full border border-gold/30 bg-gold/10 text-gold font-serif whitespace-nowrap">
                    {changingPairs.length === 1
                      ? `${changingPairs[0].origLine.yaoName || T(lang, `第${changingPairs[0].origLine.position}爻`, `L${changingPairs[0].origLine.position}`)}${T(lang, '動', '')}`
                      : T(lang, `${changingPairs.length} 爻動`, `${changingPairs.length} Changing`)}
                  </span>
                )}
                <span className="text-base font-bold text-gold hidden md:inline" aria-hidden="true">→</span>
                <span className="text-base font-bold text-gold md:hidden" aria-hidden="true">↓</span>
                {changingPairs.length === 1 && changingPairs[0].chgLine && (
                  <span className="text-[11px] text-[var(--text-muted)] whitespace-nowrap">
                    {changingPairs[0].origLine.branch}{changingPairs[0].origLine.element} → {changingPairs[0].chgLine.branch}{changingPairs[0].chgLine.element}
                  </span>
                )}
              </div>

              <HexagramVisual
                hex={d.changedHexagram}
                label={T(lang, '變卦', 'Changed')}
                showDetails
                showShiYing={false}
                highlightPositions={new Set(changingPairs.map(cp => cp.origLine.position))}
                lang={lang}
              />
            </div>
          ) : d.originalHexagram ? (
            <div className="max-w-md mx-auto">
              <HexagramVisual hex={d.originalHexagram} showDetails lang={lang} />
            </div>
          ) : null}

          {(d.guaCi || d.yaoCi || d.timing) && (
            <div className="pt-2 grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
              {d.guaCi && (
                <div>
                  <h4 className="text-gold font-serif text-xs font-medium mb-1">{T(lang, '卦辭', 'Judgment')}</h4>
                  <div className="text-[var(--text-secondary)] leading-relaxed ziwei-markdown">
                    <ReactMarkdown remarkPlugins={[remarkGfm]}>{d.guaCi}</ReactMarkdown>
                  </div>
                </div>
              )}
              {d.yaoCi && (
                <div>
                  <h4 className="text-gold font-serif text-xs font-medium mb-1">{T(lang, '爻辭', 'Line Text')}</h4>
                  <div className="text-[var(--text-secondary)] leading-relaxed ziwei-markdown">
                    <ReactMarkdown remarkPlugins={[remarkGfm]}>{d.yaoCi}</ReactMarkdown>
                  </div>
                </div>
              )}
              {d.timing && (
                <div>
                  <h4 className="text-gold font-serif text-xs font-medium mb-1">{T(lang, '應期', 'Timing')}</h4>
                  <div className="text-[var(--text-secondary)] leading-relaxed ziwei-markdown">
                    <ReactMarkdown remarkPlugins={[remarkGfm]}>{d.timing}</ReactMarkdown>
                  </div>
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
              <span className="text-gold"><ScrollIcon size={17} /></span>
              <span>{T(lang, '卦象解讀', 'Interpretation')}</span>
            </h3>
            <div className="text-[var(--text-secondary)] text-[15px] leading-[1.72] ziwei-markdown break-words">
              {hasContent ? (
                <ReactMarkdown remarkPlugins={[remarkGfm]}>{d.interpretation}</ReactMarkdown>
              ) : streaming ? (
                <p className="text-[var(--text-muted)] leading-relaxed">
                  {T(lang, '此段正在由玄機大師撰寫，請稍候片刻…', 'Being composed by Master Xuanji…')}
                </p>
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
          ...analysisSections.map((s) => ({
            key: s.label,
            icon: s.icon,
            title: s.label,
            content: s.content,
          })),
          ...(d.advice || streaming
            ? [{
                key: 'advice',
                icon: <SparkleIcon size={16} className="text-gold" />,
                title: T(lang, '建議', 'Advice'),
                content: typeof d.advice === 'string' ? d.advice : undefined,
              }]
            : []),
        ]}
      />

      {/* ═══ ④ FOOTER — key points + QA ═══ */}
      <StreamingKeyAdvice
        title={T(lang, '要點', 'Key Points')}
        icon={<SparkleIcon size={16} className="text-gold" />}
        items={d.keyPoints}
        streaming={streaming}
        delay={0.1}
      />

      {!streaming && <XuanjiChatCard readingResult={rawResult || ''} readingType="liuyao" readingId={readingId} isShared={isShared} chatMessages={chatMessages} delay={0.12} />}
    </div>
  )
}
