'use client'

import React from 'react'
import { motion } from 'framer-motion'
import { SparkleIcon } from '@/components/DivinationIcons'
import { useLang } from '../LanguageContext'
import { T } from '@/lib/i18n'

interface LuckyInfoInline {
  colors?: string[]
  directions?: string[]
  timing?: string
  direction?: string
}

interface StreamingKeyAdviceProps {
  title?: string
  icon?: React.ReactNode
  items?: string[] | null
  luckyInfo?: LuckyInfoInline | null
  streaming?: boolean
  delay?: number
  variant?: 'glass' | 'oriental'
}

const SKELETON_ADVICE: Record<string, string[]> = {
  zh: [
    '順應五行生剋平衡，凡事審時度勢，戒急用忍，靜待天時地利顯現。',
    '善用貴人吉方助力，廣結善緣，在重要轉折點保持沉著並果斷抉擇。',
    '修身養德以厚載福祿，知命順命而不惑於當下起伏，行穩方能致遠。',
  ],
  en: [
    'Harmonize with the balance of the elements; evaluate timing with patience, composure, and mindful observation.',
    'Leverage auspicious directions and benefactor support; maintain clarity and decisive action at key transitions.',
    'Cultivate virtue to anchor enduring blessings; navigate life rhythms gracefully without unnecessary haste.',
  ],
}

export default function StreamingKeyAdvice({
  title,
  icon,
  items,
  luckyInfo,
  streaming = false,
  delay = 0.1,
}: StreamingKeyAdviceProps) {
  const { lang } = useLang()
  const hasContent = Array.isArray(items) && items.length > 0

  const hasColors = Array.isArray(luckyInfo?.colors) && luckyInfo!.colors!.length > 0
  const hasDirections = Array.isArray(luckyInfo?.directions) && luckyInfo!.directions!.length > 0
  const hasTiming = typeof luckyInfo?.timing === 'string' && luckyInfo.timing.trim().length > 0
  const hasDirection = typeof luckyInfo?.direction === 'string' && luckyInfo.direction.trim().length > 0
  const hasLucky = hasColors || hasDirections || hasTiming || hasDirection

  if (!hasContent && !hasLucky && !streaming) {
    return null
  }

  const effectiveTitle = title || T(lang, '核心建議', 'Key Advice')
  const effectiveIcon = icon || <SparkleIcon size={16} className="text-gold" />
  const adviceList = hasContent ? items : T(lang, SKELETON_ADVICE.zh, SKELETON_ADVICE.en)
  const cnNumerals = ['一、', '二、', '三、', '四、', '五、', '六、', '七、', '八、']

  return (
    <motion.section
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay }}
      className="border-t border-gold/15 py-4"
    >
      <h3 className="font-serif text-base font-medium text-[var(--text-primary)] mb-2.5 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="text-gold flex-shrink-0">{effectiveIcon}</span>
          <span>{effectiveTitle}</span>
        </div>
        {streaming && !hasContent && (
          <span className="inline-flex items-center gap-1">
            <span className="w-1.5 h-1.5 rounded-full bg-gold/70 animate-pulse" />
            <span className="w-1.5 h-1.5 rounded-full bg-gold/70 animate-pulse [animation-delay:200ms]" />
            <span className="w-1.5 h-1.5 rounded-full bg-gold/70 animate-pulse [animation-delay:400ms]" />
          </span>
        )}
      </h3>

      {(hasContent || streaming) && (
        <ol
          className={`space-y-2 transition-all duration-700 ${
            streaming && !hasContent ? 'blur-[6px] opacity-60 select-none pointer-events-none' : ''
          }`}
        >
          {adviceList.map((advice, i) => (
            <li key={i} className="flex items-start gap-2.5 text-sm sm:text-[15px] leading-[1.7]">
              <span className="font-serif text-xs font-semibold text-gold w-6 flex-shrink-0 mt-1">
                {T(lang, cnNumerals[i] || `${i + 1}.`, `${i + 1}.`)}
              </span>
              <p className="text-[var(--text-secondary)] flex-1">{advice}</p>
            </li>
          ))}
        </ol>
      )}

      {hasLucky && (
        <div className="mt-3 pt-2.5 border-t border-gold/10 flex flex-wrap gap-x-8 gap-y-1.5 text-xs">
          {hasColors && (
            <div>
              <span className="text-[var(--text-muted)]">{T(lang, '幸運色', 'Lucky Colors')}</span>
              <span className="ml-2 text-[var(--text-primary)] font-medium">{luckyInfo!.colors!.join('、')}</span>
            </div>
          )}
          {hasDirections && (
            <div>
              <span className="text-[var(--text-muted)]">{T(lang, '吉方位', 'Auspicious Directions')}</span>
              <span className="ml-2 text-[var(--text-primary)] font-medium">{luckyInfo!.directions!.join('、')}</span>
            </div>
          )}
          {hasTiming && (
            <div>
              <span className="text-[var(--text-muted)]">{T(lang, '吉時', 'Auspicious Time')}</span>
              <span className="ml-2 text-[var(--text-primary)] font-medium">{luckyInfo!.timing}</span>
            </div>
          )}
          {hasDirection && (
            <div>
              <span className="text-[var(--text-muted)]">{T(lang, '吉方', 'Auspicious Direction')}</span>
              <span className="ml-2 text-[var(--text-primary)] font-medium">{luckyInfo!.direction}</span>
            </div>
          )}
        </div>
      )}
    </motion.section>
  )
}
