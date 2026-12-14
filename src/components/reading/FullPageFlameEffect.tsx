'use client'

import React, { useEffect, useState, useRef, useMemo } from 'react'
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion'
import { subscribe } from '@/lib/events'

interface FullPageFlameEffectProps {
  /**
   * Current streaming status. When streaming transitions from true to false,
   * the full-page flame effect triggers automatically.
   */
  streaming?: boolean
  /** Language for the consecration seal banner. Defaults to zh-TW. */
  lang?: string
}

interface Particle {
  id: number
  left: number // 0-100%
  size: number // 3-8px
  delay: number // 0-1.2s
  duration: number // 1.6-3.0s
  drift: number // -40 to 40px
  color: string
}

/**
 * FullPageFlameEffect — Full-Page Sacred Flame & Consecration Effect.
 *
 * Triggered when LLM generation completes (streaming true -> false or
 * `xuanji:readingComplete`), illuminating the entire reading viewport cleanly
 * (matching the frameless Sanctuary reading canvas while respecting the
 * top navbar and docked desktop Master panel).
 */
export default function FullPageFlameEffect({
  streaming = false,
}: FullPageFlameEffectProps) {
  const [active, setActive] = useState(false)
  const prevStreamingRef = useRef(streaming)
  const hasTriggeredRef = useRef(false)
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const reduceMotion = useReducedMotion()

  // Generate randomized embers once
  const embers: Particle[] = useMemo(() => {
    const colors = ['#f59e0b', '#d4a853', '#fbbf24', '#fef08a', '#ea580c', '#eab308']
    return Array.from({ length: 42 }).map((_, i) => ({
      id: i,
      left: Math.random() * 96 + 2, // 2% to 98%
      size: Math.floor(Math.random() * 5) + 3, // 3px to 7px
      delay: Math.random() * 1.2,
      duration: 1.8 + Math.random() * 1.4,
      drift: (Math.random() - 0.5) * 90,
      color: colors[i % colors.length],
    }))
  }, [])

  const triggerEffect = () => {
    if (timerRef.current) clearTimeout(timerRef.current)
    setActive(true)
    timerRef.current = setTimeout(() => {
      setActive(false)
      timerRef.current = null
    }, 3600)
  }

  // 1. Trigger when streaming transitions from true to false
  useEffect(() => {
    if (prevStreamingRef.current && !streaming && !hasTriggeredRef.current) {
      hasTriggeredRef.current = true
      triggerEffect()
    }
    prevStreamingRef.current = streaming
  }, [streaming])

  // 2. Listen to xuanji:readingComplete or explicit trigger & cleanup timer
  useEffect(() => {
    const unsubComplete = subscribe('xuanji:readingComplete', () => {
      if (!hasTriggeredRef.current) {
        hasTriggeredRef.current = true
        triggerEffect()
      }
    })

    const handleManual = () => {
      triggerEffect()
    }
    window.addEventListener('xuanji:triggerFlame', handleManual)

    return () => {
      unsubComplete()
      window.removeEventListener('xuanji:triggerFlame', handleManual)
      if (timerRef.current) clearTimeout(timerRef.current)
    }
  }, [])

  if (!active) return null

  return (
    <AnimatePresence>
      <div
        className="fixed inset-0 top-16 [.workspace-docked_&]:lg:right-[440px] [.workspace-docked_&]:xl:right-[480px] [.workspace-docked_&]:2xl:right-[520px] pointer-events-none z-40 overflow-hidden select-none"
        aria-hidden="true"
      >
        {/* Full-Page Perimeter Flame Vignette & Glow */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: [0, 1, 0.9, 0.7, 0] }}
          transition={{ duration: 3.5, times: [0, 0.15, 0.5, 0.8, 1], ease: 'easeInOut' }}
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(ellipse at 50% 50%, rgba(212, 168, 83, 0.05) 0%, rgba(245, 158, 11, 0.16) 68%, rgba(234, 88, 12, 0.3) 100%)',
            boxShadow: 'inset 0 0 90px 24px rgba(245, 158, 11, 0.38), inset 0 0 40px 12px rgba(254, 240, 138, 0.28)',
          }}
        />

        {/* Left & Right Full-Viewport Edge Flame Tongues */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: [0, 0.85, 0] }}
          transition={{ duration: 3.2, times: [0, 0.25, 1] }}
          className="absolute inset-y-0 left-0 w-20 sm:w-28"
          style={{
            background: 'linear-gradient(to right, rgba(245, 158, 11, 0.34) 0%, transparent 100%)',
            filter: 'blur(12px)',
          }}
        />
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: [0, 0.85, 0] }}
          transition={{ duration: 3.2, times: [0, 0.25, 1] }}
          className="absolute inset-y-0 right-0 w-20 sm:w-28"
          style={{
            background: 'linear-gradient(to left, rgba(245, 158, 11, 0.34) 0%, transparent 100%)',
            filter: 'blur(12px)',
          }}
        />

        {/* Bottom Flame Corona Surge */}
        <motion.div
          initial={{ opacity: 0, y: 40 }}
          animate={{ opacity: [0, 0.9, 0.8, 0], y: [30, 0, -12, -30] }}
          transition={{ duration: 3.4, times: [0, 0.2, 0.6, 1], ease: 'easeOut' }}
          className="absolute bottom-0 left-0 right-0 h-36 sm:h-48"
          style={{
            background:
              'linear-gradient(to top, rgba(234, 88, 12, 0.45) 0%, rgba(245, 158, 11, 0.3) 45%, rgba(212, 168, 83, 0.12) 75%, transparent 100%)',
            filter: 'blur(14px)',
          }}
        />

        {/* Top Flame Glow */}
        <motion.div
          initial={{ opacity: 0, y: -25 }}
          animate={{ opacity: [0, 0.7, 0.5, 0], y: [-20, 0, 8, 0] }}
          transition={{ duration: 3.2, times: [0, 0.2, 0.6, 1], ease: 'easeOut' }}
          className="absolute top-0 left-0 right-0 h-24 sm:h-32"
          style={{
            background:
              'linear-gradient(to bottom, rgba(245, 158, 11, 0.28) 0%, rgba(212, 168, 83, 0.1) 60%, transparent 100%)',
            filter: 'blur(10px)',
          }}
        />

        {/* Rising Golden Embers & Sparks across full viewport (skipped if reduceMotion) */}
        {!reduceMotion &&
          embers.map((p) => (
            <motion.div
              key={p.id}
              initial={{
                opacity: 0,
                scale: 0.2,
                x: 0,
                top: '102%',
              }}
              animate={{
                opacity: [0, 1, 0.9, 0],
                scale: [0.3, 1.2, 0.9, 0.4],
                x: [0, p.drift * 0.5, p.drift],
                top: '-8%',
              }}
              transition={{
                duration: p.duration,
                delay: p.delay,
                ease: 'easeOut',
              }}
              className="absolute rounded-full"
              style={{
                left: `${p.left}%`,
                width: `${p.size}px`,
                height: `${p.size}px`,
                backgroundColor: p.color,
                boxShadow: `0 0 ${p.size * 2.5}px ${p.color}, 0 0 ${p.size * 4}px rgba(254, 240, 138, 0.6)`,
              }}
            />
          ))}
      </div>
    </AnimatePresence>
  )
}
