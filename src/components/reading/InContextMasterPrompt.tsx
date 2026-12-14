'use client'

import { useMasterChat } from '@/components/master/MasterChatContext'
import { MasterXuanIcon } from '@/components/DivinationIcons'
import { motion } from 'framer-motion'
import { T } from '@/lib/i18n'
import { useMemo, useEffect } from 'react'

interface InContextMasterPromptProps {
  divinationType: string
  readingId?: string | null
  lang?: string
  result?: string | Record<string, unknown> | null
}

export default function InContextMasterPrompt({
  divinationType,
  readingId,
  lang = 'zh-TW',
  result,
}: InContextMasterPromptProps) {
  const { setShape, sendMessage, loading, setViewingReading } = useMasterChat()

  const getPrompts = (): string[] => {
    switch (divinationType) {
      case 'bazi':
        return T(
          lang,
          [
            '以我的命局喜用神來看，近一兩年適合換工作或創業嗎？',
            '我命中正緣與婚姻宮有何特徵？大約在何時有應期？',
            '此盤大運流年是否有相沖之處？具體該如何防範化解？',
          ],
          [
            'Based on my favorable elements, is now a good time for a career change?',
            'What are the key traits and timing for my marriage/relationship palace?',
            'Are there major elemental clashes in my current cycle, and how can I mitigate them?',
          ]
        )
      case 'ziwei':
        return T(
          lang,
          [
            '我命宮主星與三方四正配合，生平最核心的天賦長板在哪裡？',
            '當前這步十年大限，我的財帛宮與官祿宮氣數如何？',
            '星盤中化忌星落在何處？日常修身有何指引建議？',
          ],
          [
            'What is the core strength and life purpose shown by my Life Palace?',
            'How are my Wealth and Career palaces faring in my current 10-year limit?',
            'Where does the obstacle star (Hua-Ji) fall, and how can I harmonize it?',
          ]
        )
      case 'liuyao':
        return T(
          lang,
          [
            '此卦世應生剋如何？對方或外界對此事的真實態度是什麼？',
            '卦中動爻生變，此事的關鍵轉折與結果應期大概在何時？',
            '若我要全力推動此事，在人事或時機上有何趨吉避凶之法？',
          ],
          [
            'What is the true dynamic between the subject and object lines?',
            'With changing lines active, what is the critical timeline and turning point?',
            'What practical adjustments in timing or allies will maximize success?',
          ]
        )
      case 'meihua':
        return T(
          lang,
          [
            '體用五行生剋中，此事是速決順利，還是遲緩多阻？',
            '從互卦與變卦的演進來看，最終格局是吉是凶？',
            '若想化被動為主動，有何物象、顏色或時辰可為我所用？',
          ],
          [
            'In host and guest interplay, will this unfold rapidly or with delays?',
            'Looking at the mutual and resulting hexagrams, what is the final outcome?',
            'What environmental cues or optimal hours should I utilize?',
          ]
        )
      default:
        return T(
          lang,
          [
            '請大師為我精闢提煉此盤中最重要的天時玄機。',
            '面對這項結果，我當下最該防範的心性盲點是什麼？',
            '接下來的一步，大師建議我採取主動出擊還是靜觀其變？',
          ],
          [
            'Master, please summarize the single most pivotal insight of this chart.',
            'What is the core personal blind spot I should guard against right now?',
            'For my immediate next step, do you advise taking bold action or patient observation?',
          ]
        )
    }
  }

  // Dynamic LLM-generated suggested questions from divination result
  const dynamicQuestions: string[] = useMemo(() => {
    if (!result) return []
    try {
      const parsed = typeof result === 'string' ? JSON.parse(result) : result
      if (Array.isArray(parsed?.suggestedQuestions) && parsed.suggestedQuestions.length > 0) {
        return parsed.suggestedQuestions
          .filter((q: unknown): q is string => typeof q === 'string' && q.trim().length > 0)
      }
    } catch {
      // not valid JSON yet or streaming
    }
    return []
  }, [result])

  const prompts = dynamicQuestions.length > 0 ? dynamicQuestions : getPrompts()

  useEffect(() => {
    if (readingId && setViewingReading) {
      setViewingReading(readingId, dynamicQuestions.length > 0 ? dynamicQuestions : undefined)
    }
  }, [readingId, setViewingReading, dynamicQuestions])

  const handleAsk = (promptText: string) => {
    if (readingId && setViewingReading) {
      setViewingReading(readingId, dynamicQuestions.length > 0 ? dynamicQuestions : undefined)
    }
    setShape('expanded')
    if (!loading) {
      void sendMessage(promptText, { immediate: true })
    }
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45 }}
      className="oriental-sanctuary-card p-5 sm:p-6 relative overflow-hidden"
    >
      <div className="flex items-center justify-between gap-3 mb-3.5">
        <div className="flex items-center gap-2.5">
          <MasterXuanIcon size={20} className="flex-shrink-0" />
          <h3 className="font-serif text-base font-medium text-[var(--text-primary)] tracking-wide">
            {T(lang, '玄機大師', 'Master Xuanji')}
          </h3>
        </div>
        <button
          type="button"
          onClick={() => setShape('expanded')}
          className="px-3.5 py-1.5 rounded-lg text-xs font-medium bg-[#2d1f0e] text-[#faf8f0] dark:bg-[#d4a853] dark:text-[#181105] hover:opacity-90 transition-opacity cursor-pointer inline-flex items-center gap-1.5 flex-shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-gold/70"
        >
          <span>{T(lang, '展開', 'Expand')}</span>
          <span aria-hidden="true">→</span>
        </button>
      </div>

      {/* Clean hairline-divided inquiry rows */}
      <div className="divide-y divide-gold/15">
        {prompts.map((q, idx) => (
          <button
            key={idx}
            type="button"
            onClick={() => handleAsk(q)}
            disabled={loading}
            className={`w-full text-left ${idx === prompts.length - 1 ? 'pt-3 pb-0.5' : 'py-3'} text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors duration-150 text-sm flex items-center justify-between gap-3 group cursor-pointer disabled:opacity-50 rounded-md focus:outline-none focus-visible:ring-2 focus-visible:ring-gold/70`}
          >
            <span className="flex-1 leading-relaxed group-hover:underline underline-offset-4 decoration-gold/40">
              {q}
            </span>
            <span className="text-gold/60 group-hover:text-gold group-hover:translate-x-0.5 transition-all duration-150 text-xs font-sans flex-shrink-0">
              →
            </span>
          </button>
        ))}
      </div>
    </motion.div>
  )
}
