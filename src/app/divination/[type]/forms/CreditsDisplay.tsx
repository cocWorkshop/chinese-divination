'use client'

import { SparkleIcon } from '@/components/DivinationIcons'
import { useDivination } from '../DivinationContext'
import { T } from '../constants'

/**
 * Karma balance display — shown once credits are loaded (i.e. signed in).
 * Signed-out users have no balance yet, so nothing renders here; the auth
 * check happens on submit.
 */
export default function CreditsDisplay() {
  const { type, lang, credits, paipanOnly } = useDivination()

  if (!credits) return null

  return (
    <div className="flex items-center justify-between text-xs py-0.5">
      <span className="text-foreground/65 font-serif tracking-wide flex items-center gap-1.5">
        <SparkleIcon className="w-3.5 h-3.5 text-gold" />
        <span>{T(lang, '機緣餘額', 'Karma Balance')}</span>
      </span>
      <span className="text-gold font-mono font-semibold text-sm">
        {credits.credits === 999 ? '∞' : (credits.credits ?? 0)}
        {paipanOnly ? (
          <span className="text-emerald-700 dark:text-emerald-400 text-xs ml-1.5 font-sans font-normal">
            ({T(lang, '本次免費', 'free')})
          </span>
        ) : credits.costs && credits.costs[type] ? (
          <span className="text-foreground/55 text-xs ml-1.5 font-sans font-normal">
            ({T(lang, `消耗 ${credits.costs[type]} 點`, `${credits.costs[type]} pts`)})
          </span>
        ) : null}
      </span>
    </div>
  )
}
