'use client'

import { motion } from 'framer-motion'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { useLang } from '../LanguageContext'
import XuanjiChatCard from './XuanjiChatCard'
import EditorialSectionMatrix from './EditorialSectionMatrix'
import StreamingKeyAdvice from './StreamingKeyAdvice'
import {
  ELEMENT_TEXT,
  ELEMENT_PILL,
  TI_YONG_BADGE,
  FiveElementIcon,
} from './resultTheme'
import type { DivinationResultProps, OtherData, MeihuaHexagram } from '@/types/divination'
import { T } from '@/lib/i18n'
import {
  MeiHuaIcon,
  IChingIcon,
  SparkleIcon,
  SunMoonIcon,
} from '@/components/DivinationIcons'

function HexagramLine({ yang, isChanging, lang }: { yang: boolean; isChanging: boolean; lang: string }) {
  return (
    <div className="flex items-center gap-1 justify-center">
      {yang ? (
        <div className={`h-2 rounded-[3px] flex-1 ${isChanging ? 'bg-rose-600 dark:bg-rose-400' : 'bg-gold'}`} />
      ) : (
        <div className="flex-1 flex gap-2">
          <div className={`h-2 rounded-[3px] flex-1 ${isChanging ? 'bg-rose-600 dark:bg-rose-400' : 'bg-gold'}`} />
          <div className={`h-2 rounded-[3px] flex-1 ${isChanging ? 'bg-rose-600 dark:bg-rose-400' : 'bg-gold'}`} />
        </div>
      )}
      {isChanging && (
        <span className="text-rose-700 dark:text-rose-300 text-[10px] font-bold flex-shrink-0">
          {T(lang, '動', 'C')}
        </span>
      )}
    </div>
  )
}

function HexagramDisplay({
  hexagram,
  changingLine,
  label,
  stage,
  upperRole,
  lowerRole,
  lang,
}: {
  hexagram: MeihuaHexagram
  changingLine?: number
  label: string
  stage: string
  upperRole?: string
  lowerRole?: string
  lang: string
}) {
  const lines = hexagram.lines || []
  return (
    <div className="flex-1 rounded-xl border border-gold/15 bg-[var(--accent-bg)] p-3.5 text-center">
      <div className="flex items-center justify-center gap-1.5 text-[11px] mb-1">
        <span className="text-gold font-medium">{label}</span>
        <span className="text-[var(--text-muted)]">· {stage}</span>
      </div>
      <div className="text-[var(--text-primary)] font-serif text-base font-semibold mb-3">{hexagram.name}</div>
      <div className="flex flex-col gap-1.5 max-w-[104px] mx-auto my-2">
        {[...lines].reverse().map((line, i) => {
          const lineNum = lines.length - i
          return <HexagramLine key={i} yang={line === 1} isChanging={changingLine === lineNum} lang={lang} />
        })}
      </div>
      <div className="mt-3 pt-2 border-t border-gold/10 flex items-center justify-center gap-2 text-xs flex-wrap">
        <span className={`inline-flex items-center gap-1 ${ELEMENT_TEXT[hexagram.upper?.element || ''] || 'text-gold'}`}>
          {upperRole && (
            <span className={`px-1 rounded text-[10px] font-semibold ${upperRole === '體' || upperRole === 'Ti' ? 'bg-[#2d1f0e] text-[#faf8f0] dark:bg-[#d4a853] dark:text-[#181105]' : 'border border-gold/30 bg-gold/10 text-gold'}`}>
              {upperRole}
            </span>
          )}
          <span>{hexagram.upper?.name}({hexagram.upper?.element})</span>
        </span>
        <span className="text-[var(--card-border)]">/</span>
        <span className={`inline-flex items-center gap-1 ${ELEMENT_TEXT[hexagram.lower?.element || ''] || 'text-gold'}`}>
          {lowerRole && (
            <span className={`px-1 rounded text-[10px] font-semibold ${lowerRole === '體' || lowerRole === 'Ti' ? 'bg-[#2d1f0e] text-[#faf8f0] dark:bg-[#d4a853] dark:text-[#181105]' : 'border border-gold/30 bg-gold/10 text-gold'}`}>
              {lowerRole}
            </span>
          )}
          <span>{hexagram.lower?.name}({hexagram.lower?.element})</span>
        </span>
      </div>
    </div>
  )
}

function adaptPaipanData(data: Record<string, unknown>): Record<string, unknown> {
  if (!data.paipanOnly || !data.meihua) return data
  const meihuaData = data.meihua as Record<string, unknown>
  return { meihuaChart: meihuaData, subType: 'meihua', paipanOnly: true, sections: { situation: '（只排盤模式，不含解盤）' } }
}

export default function OtherResult({ data, isShared, rawResult, readingId, readingType, chatMessages, streaming }: DivinationResultProps) {
  const { lang } = useLang()
  const d = adaptPaipanData(data) as unknown as OtherData
  const mc = d.meihuaChart
  const hasMeihuaData = !!mc?.benGua

  // Deterministic Ti/Yong assignment on benGua upper/lower trigrams
  const isLowerChanging = typeof mc?.changingLine === 'number' ? mc.changingLine <= 3 : undefined
  const benUpperRole = isLowerChanging === true
    ? T(lang, '體', 'Ti')
    : isLowerChanging === false
    ? T(lang, '用', 'Yong')
    : undefined
  const benLowerRole = isLowerChanging === true
    ? T(lang, '用', 'Yong')
    : isLowerChanging === false
    ? T(lang, '體', 'Ti')
    : undefined

  return (
    <div className="space-y-2">
      {/* ═══ ① CHART — Unified Oriental Sanctuary Chart Card: 3-stage evolution first + Ti-Yong & Chart Metadata Below ═══ */}
      {hasMeihuaData ? (
        <div className="oriental-sanctuary-card p-5 sm:p-6 mb-5">
          <div className="space-y-5">
            {/* 3-Stage Evolution Axis: 本卦·起始 → 互卦·過程 → 變卦·終局 */}
            {mc.benGua && mc.huGua && mc.bianGua && (
              <div className="flex flex-col sm:flex-row items-stretch gap-2.5">
                <HexagramDisplay
                  hexagram={mc.benGua}
                  changingLine={mc.changingLine}
                  label={T(lang, '本卦', 'Original')}
                  stage={T(lang, '起始', 'Start')}
                  upperRole={benUpperRole}
                  lowerRole={benLowerRole}
                  lang={lang}
                />
                <div className="flex items-center justify-center text-sm font-bold text-gold flex-shrink-0" aria-hidden="true">
                  <span className="hidden sm:inline">→</span>
                  <span className="sm:hidden">↓</span>
                </div>
                <HexagramDisplay
                  hexagram={mc.huGua}
                  label={T(lang, '互卦', 'Mutual')}
                  stage={T(lang, '過程', 'Process')}
                  lang={lang}
                />
                <div className="flex items-center justify-center text-sm font-bold text-gold flex-shrink-0" aria-hidden="true">
                  <span className="hidden sm:inline">→</span>
                  <span className="sm:hidden">↓</span>
                </div>
                <HexagramDisplay
                  hexagram={mc.bianGua}
                  label={T(lang, '變卦', 'Changed')}
                  stage={T(lang, '終局', 'Outcome')}
                  lang={lang}
                />
              </div>
            )}

            {/* Ti-Yong Relationship with Five-Element SVG Icons + Compact Chart Metadata Footer */}
            {mc.tiGua && mc.yongGua && (
              <div className="pt-2 space-y-2.5">
                <div className="flex flex-wrap items-center justify-center gap-5 sm:gap-7 text-center">
                  <div className="inline-flex flex-col items-center">
                    <div className="text-[var(--text-muted)] text-xs mb-1">{T(lang, '體卦（己方）', 'Ti (Self)')}</div>
                    <div className={`inline-flex items-center gap-1.5 font-serif text-lg font-semibold ${ELEMENT_TEXT[mc.tiGua.element] || 'text-gold'}`}>
                      <span>{mc.tiGua.symbol} {mc.tiGua.name}</span>
                      <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-xs font-medium ${ELEMENT_PILL[mc.tiGua.element] || 'border-gold/25 text-gold'}`}>
                        <FiveElementIcon element={mc.tiGua.element} size={12} />
                        <span>{mc.tiGua.element}</span>
                      </span>
                    </div>
                  </div>
                  {mc.tiYongRelation && (
                    <span className={`px-3.5 py-1 rounded-full border text-xs font-semibold ${TI_YONG_BADGE[mc.tiYongRelation] || 'border-gold/30 text-gold bg-gold/10'}`}>
                      {mc.tiYongRelation}
                    </span>
                  )}
                  <div className="inline-flex flex-col items-center">
                    <div className="text-[var(--text-muted)] text-xs mb-1">{T(lang, '用卦（外境）', 'Yong (External)')}</div>
                    <div className={`inline-flex items-center gap-1.5 font-serif text-lg font-semibold ${ELEMENT_TEXT[mc.yongGua.element] || 'text-gold'}`}>
                      <span>{mc.yongGua.symbol} {mc.yongGua.name}</span>
                      <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-xs font-medium ${ELEMENT_PILL[mc.yongGua.element] || 'border-gold/25 text-gold'}`}>
                        <FiveElementIcon element={mc.yongGua.element} size={12} />
                        <span>{mc.yongGua.element}</span>
                      </span>
                    </div>
                  </div>
                </div>
                {mc.tiYongAnalysis && (
                  <p className="text-[var(--text-muted)] text-xs text-center leading-relaxed">{mc.tiYongAnalysis}</p>
                )}
              </div>
            )}

            <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-xs text-[var(--text-muted)]">
              <span>{T(lang, '農曆', 'Lunar')} {mc.lunarYear}/{mc.lunarMonth}/{mc.lunarDay}</span>
              {mc.yearBranch && <span>{T(lang, '年支', 'Year')} {mc.yearBranch}{mc.yearNum != null ? `（${mc.yearNum}）` : ''}</span>}
              {mc.upperNum != null && <span>{T(lang, '上卦數', 'Upper')} {mc.upperNum}</span>}
              {mc.lowerNum != null && <span>{T(lang, '下卦數', 'Lower')} {mc.lowerNum}</span>}
              {mc.changingLine != null && (
                <span className="text-rose-700 dark:text-rose-300 font-medium">
                  {T(lang, `動爻：第${mc.changingLine}爻`, `Changing: Line ${mc.changingLine}`)}
                </span>
              )}
            </div>
          </div>
        </div>
      ) : (
        /* Fallback: trigram cards for non-meihua types */
        <div className="oriental-sanctuary-card p-5 sm:p-6 mb-5">
          <div className="grid grid-cols-3 gap-3">
            {[
              { label: T(lang, '體卦（上）', 'Ti (Upper)'), data: d.trigrams?.upper },
              { label: T(lang, '用卦（下）', 'Yong (Lower)'), data: d.trigrams?.lower },
              { label: T(lang, '變卦', 'Changed'), data: d.trigrams?.transformed },
            ].map(({ label, data: t }) => (
              <div key={label} className="rounded-xl border border-gold/15 bg-[var(--accent-bg)] p-4 text-center">
                <div className="text-[var(--text-muted)] text-xs mb-2">{label}</div>
                <div className="text-4xl mb-1 text-gold">{t?.symbol || '☰'}</div>
                <div className="text-[var(--text-primary)] font-serif font-medium">{t?.name || '?'}</div>
                {t?.element && (
                  <div className={`text-xs mt-1 inline-flex items-center gap-1 ${ELEMENT_TEXT[t.element] || 'text-[var(--text-muted)]'}`}>
                    <FiveElementIcon element={t.element} size={12} />
                    <span>{t.element}</span>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ═══ ② OVERVIEW — situation/interpretation, always visible ═══ */}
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
              <span className="text-gold"><MeiHuaIcon size={17} /></span>
              <span>{T(lang, '體卦分析', 'Ti Analysis')}</span>
            </h3>
            <div className="text-[var(--text-secondary)] text-[15px] leading-[1.72] ziwei-markdown break-words">
              {hasContent ? (
                <ReactMarkdown remarkPlugins={[remarkGfm]}>{content!}</ReactMarkdown>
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
          { key: 'inquiry', icon: <IChingIcon size={16} />, title: T(lang, '用卦分析', 'Yong Analysis'), content: d.sections?.inquiry },
          { key: 'interaction', icon: <SparkleIcon size={16} className="text-gold" />, title: T(lang, '體用關係', 'Ti-Yong Relationship'), content: d.sections?.interaction },
          { key: 'timeline', icon: <SunMoonIcon size={16} isDark={true} color="var(--gold)" />, title: T(lang, '時間推斷', 'Timing'), content: d.sections?.timeline },
        ]}
      />

      {/* ═══ ④ FOOTER — advice + QA ═══ */}
      <StreamingKeyAdvice
        title={T(lang, '核心建議', 'Key Advice')}
        icon={<SparkleIcon size={16} className="text-gold" />}
        items={d.keyAdvice}
        streaming={streaming}
        delay={0.08}
      />

      {!streaming && <XuanjiChatCard readingResult={rawResult || ''} readingType={readingType || 'meihua'} readingId={readingId} isShared={isShared} chatMessages={chatMessages} delay={0.12} />}
    </div>
  )
}
