'use client'

import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import YinYangIcon from '@/components/YinYangIcon'
import BackButton from '@/components/BackButton'
import { DivinationIcon } from '@/components/DivinationIcons'
import { useDivination } from './DivinationContext'
import { T } from './constants'
import DivinationForm from './forms/DivinationForm'
import GeneratingState from './components/GeneratingState'
import ReadingPanel from './components/ReadingPanel'
import CacheDialog from './components/CacheDialog'

/**
 * Stage orchestrator — switches between form (stage 1), generating
 * indicator (stage 2) and reading result (stage 3) based on the stream
 * state, without any route change.
 *
 * The result stage early-returns <ReadingPanel>, which renders the exact
 * same <ReadingResultView> the saved-reading page uses — so the divination
 * result and the dashboard-opened reading are an identical page (the only
 * difference, streaming, is handled inside that view via props).
 */
export default function DivinationFlow() {
  const { lang, info, type, loading, streaming, hasLLMContent, result } = useDivination()

  // One-render gate (formerly a role-tier check). Kept so the first paint
  // matches the original behavior and avoids a hydration flash.
  const [tierChecked, setTierChecked] = useState(false)
  useEffect(() => { setTierChecked(true) }, [])

  if (!tierChecked) return null

  const showGenerating = (loading && !streaming && !result) || (streaming && !hasLLMContent)
  const showResult = hasLLMContent || (!streaming && result)

  // Stage 3 — the result is its own full-width page, identical to /reading/[id].
  if (showResult) return <ReadingPanel />

  // Stages 1 & 2 — form / generating share the narrower form layout.
  // Uses flex-1 without forced viewport min-height so short forms fit inside one
  // viewport with the global Footer visible directly at the bottom.
  return (
    <div
      className={`flex-1 flex flex-col ${showGenerating ? 'py-3 sm:py-4' : 'py-5 sm:py-7'} px-3 sm:px-4 max-w-3xl mx-auto w-full`}
    >
      <CacheDialog />

      {/* Desktop optical vertical center (md+): balances short forms (QiMen, MeiHua, LiuYao,
          IChing, FengShui) gently above dead-center while collapsing cleanly to 0 for tall forms.
          During Stage 2 (showGenerating), switch to flex-1 flex-col so MysticalLoader fills the
          exact viewport height between Navbar and Footer with zero overflow on desktop. */}
      <div className={showGenerating ? 'flex-1 flex flex-col w-full' : 'w-full md:my-auto md:pb-8'}>
        {/* Unified Horizontal Header: Top-Left Minimal Back + Inline Icon & Title */}
        {!showGenerating && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.25 }}
            className="flex flex-wrap items-center gap-3 mb-5"
          >
            <BackButton fallbackHref="/divination" />
            <span className="h-4 w-px bg-gold/25 shrink-0" aria-hidden="true" />
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-lg bg-surface/85 border border-gold/25 flex items-center justify-center shrink-0">
                {type === 'iching' ? (
                  <YinYangIcon size={18} className="text-gold" />
                ) : (
                  <DivinationIcon type={type} className="w-4 h-4 text-gold" />
                )}
              </div>
              <h1 className="text-xl sm:text-2xl font-serif text-gold font-medium tracking-wide truncate">
                {T(lang, info.twName, info.enName)}
              </h1>
            </div>
          </motion.div>
        )}

        {/* Stage 1 — form */}
        {!result && !loading && <DivinationForm />}

        {/* Stage 2 — generating */}
        {showGenerating && <GeneratingState />}
      </div>
    </div>
  )
}
