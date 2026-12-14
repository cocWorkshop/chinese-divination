'use client'

import { motion } from 'framer-motion'
import { useDivination } from '../../DivinationContext'
import { T, labelCls } from '../../constants'

/**
 * Solar/Lunar calendar toggle. `layoutId` must be unique per mount so the
 * framer-motion shared-layout pill animates within its own group (bazi and
 * ziwei render separate instances).
 */
export default function CalendarToggle({ layoutId }: { layoutId: string }) {
  const { form, setField, lang } = useDivination()
  return (
    <div>
      <span className={labelCls}>{T(lang, '曆法', 'Calendar')}</span>
      <div className="inline-flex p-0.5 rounded-xl border border-gold/20 bg-elevated/70 h-[42px] items-center">
        {([['solar', '公曆', 'Solar'], ['lunar', '農曆', 'Lunar']] as const).map(([val, zh, en]) => (
          <motion.button
            key={val}
            type="button"
            onClick={() => setField('lunarToggle', val)}
            className={`px-4 h-full rounded-lg text-xs sm:text-sm font-serif font-medium transition-colors relative cursor-pointer ${
              form.lunarToggle === val
                ? 'text-[#faf8f0] dark:text-[#191205]'
                : 'text-foreground/65 hover:text-foreground'
            }`}
          >
            {form.lunarToggle === val && (
              <motion.div
                layoutId={layoutId}
                className="absolute inset-0 rounded-lg bg-[#261a0b] dark:bg-gold shadow-sm"
                transition={{ type: 'spring', bounce: 0.2, duration: 0.35 }}
              />
            )}
            <span className="relative z-10">{T(lang, zh, en)}</span>
          </motion.button>
        ))}
      </div>
    </div>
  )
}
