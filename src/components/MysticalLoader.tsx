'use client'

import { useState, useEffect, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import YinYangIcon from '@/components/YinYangIcon'
import { getRandomPlaylist, TipPlaylist } from './divinationTips'
import { T } from '@/lib/i18n'
import { publish } from '@/lib/events'

interface MysticalLoaderProps {
  lang?: string
  variant?: 'divination' | 'chat' | 'page'
  divinationType?: string
  startTime?: number // Unix timestamp (ms) for elapsed timer — defaults to Date.now() on mount
  /**
   * When provided, a "cancel and return to the form" affordance appears after
   * 5 minutes of waiting (form inputs are preserved by the caller). Omit on
   * surfaces where cancelling has no meaning (e.g. polling a pending reading).
   */
  onCancel?: () => void
  size?: 'sm' | 'md' | 'lg'
  message?: string
}

export default function MysticalLoader({
  lang = 'zh-TW',
  variant = 'page',
  divinationType,
  startTime,
  onCancel,
  size = 'md',
  message,
}: MysticalLoaderProps) {
  const [elapsed, setElapsed] = useState(0)
  const containerRef = useRef<HTMLDivElement>(null)
  const slotRef = useRef<HTMLDivElement>(null)
  const coreRef = useRef<HTMLDivElement>(null)
  const captionRef = useRef<HTMLDivElement>(null)

  // Educational tips playlist (selected once on mount for divination ritual mode)
  const playlistRef = useRef<TipPlaylist | null>(null)
  if (variant === 'divination' && divinationType && !playlistRef.current) {
    playlistRef.current = getRandomPlaylist(divinationType)
  }
  const playlist = playlistRef.current
  const hasTips = variant === 'divination' && Boolean(playlist && playlist.length > 0)
  const [tipIndex, setTipIndex] = useState(0)

  // Tip rotation: 7 seconds per tip (only active in divination ritual mode)
  useEffect(() => {
    if (!hasTips) return
    const interval = setInterval(() => {
      setTipIndex(i => (i + 1) % playlist!.length)
    }, 7000)
    return () => clearInterval(interval)
  }, [hasTips, playlist])

  // Elapsed timer for timeout reassurance / cancel affordance
  useEffect(() => {
    if (variant !== 'divination') return
    const start = startTime || Date.now()
    setElapsed(Math.floor((Date.now() - start) / 1000))
    const interval = setInterval(() => {
      setElapsed(Math.floor((Date.now() - start) / 1000))
    }, 1000)
    return () => clearInterval(interval)
  }, [variant, startTime])

  // Broadcast live compass-slot geometry to global StarField for celestial ritual linkage
  useEffect(() => {
    if (variant !== 'divination') return

    const emitMetrics = () => {
      const slotEl = slotRef.current
      if (!slotEl) return
      const slotRect = slotEl.getBoundingClientRect()
      if (slotRect.width <= 0 || slotRect.height <= 0) return

      const coreRect = coreRef.current?.getBoundingClientRect()
      const captionRect = captionRef.current?.getBoundingClientRect()
      const workspaceRect = containerRef.current?.closest('main')?.getBoundingClientRect()

      const centerX = slotRect.left + slotRect.width / 2
      const centerY = slotRect.top + slotRect.height / 2
      const slotRadius = slotRect.width / 2
      const coreRadius = coreRect && coreRect.width > 0 ? coreRect.width / 2 : slotRadius * 0.24

      publish('xuanji:celestialRitual', {
        active: true,
        centerX,
        centerY,
        coreRadius,
        slotRadius,
        safeTopY: 72,
        safeBottomY:
          captionRect && captionRect.height > 0
            ? Math.min(window.innerHeight - 24, captionRect.top - 14)
            : window.innerHeight - 64,
        safeLeftX: workspaceRect ? Math.max(16, workspaceRect.left + 16) : 16,
        safeRightX: workspaceRect ? Math.min(window.innerWidth - 16, workspaceRect.right - 16) : window.innerWidth - 16,
      })
    }

    emitMetrics()
    const rafId = requestAnimationFrame(emitMetrics)

    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(emitMetrics) : null
    if (ro) {
      if (slotRef.current) ro.observe(slotRef.current)
      if (containerRef.current) ro.observe(containerRef.current)
      const mainEl = containerRef.current?.closest('main')
      if (mainEl) ro.observe(mainEl)
    }

    window.addEventListener('resize', emitMetrics, { passive: true })
    window.addEventListener('scroll', emitMetrics, { passive: true })

    return () => {
      cancelAnimationFrame(rafId)
      ro?.disconnect()
      window.removeEventListener('resize', emitMetrics)
      window.removeEventListener('scroll', emitMetrics)
      publish('xuanji:celestialRitual', { active: false })
    }
  }, [variant])

  if (variant === 'chat') {
    return (
      <div className="flex items-center gap-2 py-2" role="status">
        <motion.div className="flex gap-1">
          {[0, 1, 2].map(i => (
            <motion.div
              key={i}
              className="w-2 h-2 rounded-full bg-gold"
              animate={{ opacity: [0.3, 1, 0.3], scale: [0.8, 1.2, 0.8] }}
              transition={{ duration: 1.2, repeat: Infinity, delay: i * 0.2 }}
            />
          ))}
        </motion.div>
        <span className="text-foreground/40 text-xs">{T(lang, '破解玄機中...', 'Deciphering the hidden path...')}</span>
      </div>
    )
  }

  if (variant === 'page') {
    const iconSize = size === 'sm' ? 28 : size === 'md' ? 36 : 48
    return (
      <div className="flex flex-col items-center justify-center py-6 gap-3" role="status">
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ duration: 8, repeat: Infinity, ease: 'linear' }}
        >
          <YinYangIcon
            size={iconSize}
            className="drop-shadow-[0_2px_8px_rgba(45,31,14,0.12)] dark:drop-shadow-[0_0_15px_rgba(212,168,83,0.5)]"
          />
        </motion.div>
        <p className="text-gold-dark dark:text-gold/70 text-sm font-serif">
          {message || T(lang, '載入中...', 'Loading...')}
        </p>
      </div>
    )
  }

  return (
    <motion.div
      ref={containerRef}
      className="flex-1 flex flex-col items-center justify-between min-h-[380px] py-2 sm:py-3"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.9, ease: 'easeOut' }}
      role="status"
      aria-label={T(lang, '排盤推演中', 'Calculating divination chart')}
    >
      {/* Upper breathing spacer — balances optical center slightly above dead-center */}
      <div className="flex-1 min-h-3" aria-hidden="true" />

      {/* Central compass slot: global StarField aligns Polaris, Octagonal Post-Heaven Bagua,
          24 Mountains, Shao Yong 64 Hexagrams, 28 Lunar Mansions, Ziwei Walls, Dippers,
          Four Symbols, Milky Way, and Five Planets seamlessly around this spinning Taiji core. */}
      <div
        ref={slotRef}
        className="relative aspect-square flex items-center justify-center shrink-0 pointer-events-none"
        style={{ width: 'clamp(240px, 42vmin, 390px)' }}
      >
        <motion.div
          ref={coreRef}
          className="relative w-[24%] aspect-square flex items-center justify-center"
          initial={{ opacity: 0, scale: 0.72 }}
          animate={{ opacity: 1, scale: 1, rotate: 360 }}
          transition={{
            opacity: { duration: 0.9, ease: 'easeOut' },
            scale: { duration: 1.0, ease: [0.16, 1, 0.3, 1] },
            rotate: { duration: 10, repeat: Infinity, ease: 'linear' },
          }}
        >
          <YinYangIcon
            size={200}
            className="w-full h-full drop-shadow-[0_4px_20px_rgba(45,31,14,0.18)] dark:drop-shadow-[0_0_24px_rgba(212,168,83,0.5)]"
          />
        </motion.div>
      </div>

      {/* Lower sky clearance spacer — keeps revolving outer constellations clear of the bottom caption */}
      <div className="flex-1 min-h-8 sm:min-h-12" aria-hidden="true" />

      {/* Lower sanctuary caption dock: single educational tip line + optional timeout/cancel affordances */}
      <div ref={captionRef} className="flex flex-col items-center gap-3 w-full max-w-xl px-4 pb-1">
        {hasTips && (
          <motion.div
            className="flex items-center justify-center min-h-[2.25rem]"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.4 }}
          >
            <AnimatePresence mode="wait">
              <motion.p
                key={tipIndex}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.55 }}
                className="px-4 py-1.5 rounded-full backdrop-blur-md bg-[#f3efe6]/75 dark:bg-[#0b0c0e]/55 border border-[#946a0b]/15 dark:border-[#e0b865]/15 text-[#5c5246] dark:text-[#b8b0a2] text-xs sm:text-[13px] text-center leading-relaxed tracking-[0.05em] font-serif"
              >
                {T(lang, playlist![tipIndex].zh, playlist![tipIndex].en)}
              </motion.p>
            </AnimatePresence>
          </motion.div>
        )}

        {/* Timeout reassurance — appears gently after 3 minutes */}
        {elapsed >= 180 && (
          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="text-xs text-center max-w-xs mx-auto leading-relaxed font-serif"
            style={{ color: 'var(--text-muted)' }}
          >
            {T(
              lang,
              '天機深邃，宗師正逐層參詳命脈氣候 — 靜候片刻，機緣即顯。',
              'The celestial path runs deep. Master Xuanji is contemplating the chart layers — please remain peacefully present.',
            )}
          </motion.p>
        )}

        {/* Cancel & return — after 5 minutes the wait may be a hung call; caller preserves form inputs */}
        {onCancel && elapsed >= 300 && (
          <motion.button
            type="button"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            onClick={onCancel}
            className="px-4 py-2 rounded-lg text-xs transition-colors hover:bg-gold/10"
            style={{ color: 'var(--gold)', border: '1px solid var(--border-gold)' }}
          >
            {T(lang, '取消並返回表單（已填資料會保留）', 'Cancel and return to the form (your inputs are kept)')}
          </motion.button>
        )}
      </div>
    </motion.div>
  )
}
