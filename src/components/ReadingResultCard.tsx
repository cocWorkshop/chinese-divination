'use client'

import { motion } from 'framer-motion'
import dynamic from 'next/dynamic'
import ResultRenderer from '@/components/results/ResultRenderer'
import PersonInfoHeader from '@/components/results/PersonInfoHeader'
import ReadingFeedback from '@/components/ReadingFeedback'
import InContextMasterPrompt from '@/components/reading/InContextMasterPrompt'
import GoldenRippleStyle from '@/components/GoldenRippleStyle'
import FullPageFlameEffect from '@/components/reading/FullPageFlameEffect'

const FatePosterSection = dynamic(() => import('@/components/reading/FatePosterModal'), { ssr: false })

export interface ReadingResultCardProps {
  type: string
  result: string
  readingId: string | null
  lang: string
  question?: string | null
  subjectName?: string | null
  birthInfo?: {
    birthDate?: string
    birthTime?: string
    gender?: string
    calendarType?: string
    birthPlace?: string
    exactTime?: string
  } | null
  inputData?: Record<string, unknown> | null
  createdAt?: string
  targetType?: string
  familyMember?: { relation: string; name: string | null } | null
  shareToken?: string | null
  rating?: number | null
  /** Live SSE streaming — adds full-page golden stream aura and forwards `streaming` to the renderer. */
  streaming?: boolean
}

/**
 * The single source of truth for presenting a reading result. Shared by the
 * divination flow (live, streaming) and the saved-reading page (history).
 * The ONLY behavioral difference between those two is the `streaming` flag —
 * everything else (basic info header, feedback, collapsible share center,
 * rendering) is identical.
 *
 * Surrounding chrome (back / new-reading buttons, pending & failed states)
 * lives in the wrapping pages, not here.
 */
export default function ReadingResultCard({
  type, result, readingId, lang, question, subjectName, birthInfo, inputData, createdAt,
  targetType, familyMember, shareToken, rating, streaming = false,
}: ReadingResultCardProps) {
  const canShare = !!readingId && !streaming

  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      className="relative w-full max-w-full overflow-x-clip transition-all duration-700"
    >
      {streaming && (
        <>
          <GoldenRippleStyle />
          {/* Full-page streaming celestial golden perimeter stream (zero boxed card border!) */}
          <div
            className="golden-ripple-fullpage fixed inset-0 top-16 [.workspace-docked_&]:lg:right-[440px] [.workspace-docked_&]:xl:right-[480px] [.workspace-docked_&]:2xl:right-[520px] pointer-events-none z-30"
            aria-hidden="true"
          />
        </>
      )}
      <FullPageFlameEffect streaming={streaming} lang={lang} />

      {/* Frameless Sanctuary Header: oracle type, date, chart/question headline & authentic metadata */}
      <PersonInfoHeader
        readingType={type}
        targetType={targetType}
        familyMember={familyMember}
        subjectName={subjectName}
        question={question}
        birthInfo={birthInfo}
        inputData={inputData}
        createdAt={createdAt}
        result={result}
      />

      {streaming && (
        <div
          className="-mt-6 mb-6 h-[2px] w-full overflow-hidden rounded-full bg-gold/15 relative"
          role="status"
          aria-label="Streaming reading"
        >
          <motion.div
            className="absolute inset-y-0 w-1/3 rounded-full"
            style={{
              background: 'linear-gradient(90deg, transparent 0%, var(--gold) 50%, transparent 100%)',
            }}
            initial={{ x: '-100%' }}
            animate={{ x: '400%' }}
            transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }}
          />
        </div>
      )}

      <ResultRenderer
        result={result}
        type={type}
        readingId={readingId}
        streaming={streaming}
        subjectName={subjectName}
        birthInfo={birthInfo}
        createdAt={createdAt}
      />

      {/* Quiet Closing Stack */}
      {!streaming && (
        <div className="mt-7 space-y-5">
          {/* In-Context Master Consultation Prompts — once reading is complete */}
          <InContextMasterPrompt
            divinationType={type}
            readingId={readingId}
            lang={lang}
            result={result}
          />

          {/* Feedback widget — only once a saved reading exists (not mid-stream) */}
          {canShare && (
            <ReadingFeedback readingId={readingId!} initialRating={rating} />
          )}

          {/* Collapsible Fate Poster & Social Share Section — directly below Feedback, collapsed by default */}
          {canShare && (
            <FatePosterSection
              readingId={readingId!}
              shareToken={shareToken}
              divinationType={type}
              subjectName={subjectName}
              result={result}
              createdAt={createdAt}
              lang={lang}
              defaultOpen={false}
            />
          )}
        </div>
      )}
    </motion.div>
  )
}
