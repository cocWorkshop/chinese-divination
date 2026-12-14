'use client'

/**
 * Reusable accordion drawer for V2 result renderers.
 *
 * Default behavior: **all drawers open**. The user can collapse any
 * individual section but doesn't have to hunt for the open one — the
 * full reading is visible top-to-bottom on first paint, which matches
 * the streaming UX (sections fill in as they arrive).
 *
 * Each drawer owns its own `open` state — no parent coordination
 * required. Replaces the older "one-section-at-a-time" accordion.
 *
 * Used by Bazi V2, Ziwei V2, Liu Yao, Qi Men, Feng Shui, Mei Hua,
 * I Ching V2 — anywhere a result has multiple long-form prose sections.
 */

import { useState, type ReactNode } from 'react'
import { motion, AnimatePresence } from 'framer-motion'

interface SectionDrawerProps {
  /** Icon or graphic shown in the title row. */
  icon?: ReactNode
  /** Title text — translated by the caller before passing in. */
  title: ReactNode
  /** Optional decoration on the right of the title (e.g. typing-dot
   *  placeholder during streaming). Rendered before the chevron. */
  trailing?: ReactNode
  /** Drawer body. Caller provides whatever it wants — markdown, custom
   *  layout, etc. SectionDrawer only owns the chrome + animation. */
  children: ReactNode
  /** Override the initial open state. Defaults to true ("all open" UX). */
  defaultOpen?: boolean
  /** Optional callback fired when open state toggles. */
  onToggle?: (isOpen: boolean) => void
  /**
   * Title alignment. Default `'left'` matches regular section drawers;
   * use `'center'` for the top-level chart drawer (paipan / 命盤 /
   * 卦象 / 格局) so it visually announces itself as a different category
   * from the prose sections beneath.
   */
  align?: 'left' | 'center'
  /**
   * Size variant. `'lg'` = top-level chart centerpiece rendered in the single
   * anchor `.oriental-sanctuary-card`. Default `'md'` for regular prose sections.
   */
  size?: 'md' | 'lg'
  /**
   * Visual chrome variant:
   * - `'editorial'` (default when `size === 'md'`): compact hairline-separated
   *   reading section for serene continuous scroll reading (no nested boxes).
   * - `'card'` (default when `size === 'lg'`): unified `.oriental-sanctuary-card`
   *   anchor container for structured charts.
   */
  variant?: 'card' | 'editorial'
  /** Optional concise inline summary displayed beside the editorial section title. */
  subtitle?: ReactNode
  /** Whether to draw a top hairline on the editorial variant (default true for text sections). */
  bordered?: boolean
}

export default function SectionDrawer({
  icon,
  title,
  subtitle,
  trailing,
  children,
  defaultOpen = true,
  onToggle,
  align = 'left',
  size = 'md',
  variant,
  bordered = true,
}: SectionDrawerProps) {
  const [open, setOpen] = useState(defaultOpen)
  const isLg = size === 'lg'
  const effectiveVariant = variant ?? (isLg ? 'card' : 'editorial')
  const isCenter = align === 'center' && effectiveVariant === 'card'

  const handleToggle = () => {
    const next = !open
    setOpen(next)
    onToggle?.(next)
  }

  if (effectiveVariant === 'editorial') {
    return (
      <section className={bordered ? 'border-t border-gold/15' : ''}>
        <button
          type="button"
          onClick={handleToggle}
          className="w-full py-3.5 flex items-center justify-between gap-3 text-left cursor-pointer group rounded-lg transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-gold/70"
        >
          <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5 flex-1 min-w-0">
            <span className="font-serif text-base font-medium text-[var(--text-primary)] inline-flex items-center gap-2">
              {icon != null && <span className="flex-shrink-0 text-gold" aria-hidden>{icon}</span>}
              <span>{title}</span>
            </span>
            {subtitle != null && (
              <span className="text-xs text-gold font-normal">{subtitle}</span>
            )}
          </div>
          {trailing != null && <span className="flex-shrink-0">{trailing}</span>}
          <span
            className="text-[var(--text-muted)] group-hover:text-gold flex-shrink-0 transition-transform duration-200 ml-1"
            style={{ transform: open ? 'rotate(180deg)' : 'rotate(0deg)' }}
            aria-hidden
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <path d="m6 9 6 6 6-6" />
            </svg>
          </span>
        </button>
        <AnimatePresence initial={false}>
          {open && (
            <motion.div
              key="body"
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.22 }}
              className="overflow-hidden"
            >
              <div className="pb-4 pt-0.5 overflow-x-auto">
                {children}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </section>
    )
  }

  return (
    <div className="oriental-sanctuary-card overflow-hidden mb-5 transition-all duration-300">
      <button
        type="button"
        onClick={handleToggle}
        className={`w-full ${isLg ? 'px-5 sm:px-7 py-4 sm:py-5 min-h-[52px]' : 'px-4 sm:px-5 py-3.5 min-h-[44px]'} flex items-center gap-2.5 ${isCenter ? 'justify-center' : 'text-left'} cursor-pointer transition-colors hover:bg-gold/5 focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-gold/70`}
      >
        {isCenter ? (
          <>
            <span className="flex-1" />
            <span className={`font-serif flex items-center gap-2.5 text-[var(--text-primary)] ${isLg ? 'text-base sm:text-lg tracking-wide font-medium' : 'text-sm sm:text-base'}`}>
              {icon != null && <span className="flex-shrink-0 text-gold" aria-hidden>{icon}</span>}
              <span>{title}</span>
            </span>
            {trailing != null && <span className="flex-shrink-0">{trailing}</span>}
            <span className="flex-1 flex justify-end">
              <span
                className="text-[var(--text-muted)] transition-transform duration-200 flex-shrink-0"
                style={{ transform: open ? 'rotate(180deg)' : 'rotate(0deg)' }}
                aria-hidden
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                  <path d="m6 9 6 6 6-6" />
                </svg>
              </span>
            </span>
          </>
        ) : (
          <>
            <span className={`font-serif flex items-center gap-2.5 flex-1 min-w-0 text-[var(--text-primary)] ${isLg ? 'text-base sm:text-lg tracking-wide font-medium' : 'text-sm sm:text-base'}`}>
              {icon != null && <span className="flex-shrink-0 text-gold" aria-hidden>{icon}</span>}
              <span className="truncate">{title}</span>
            </span>
            {trailing != null && <span className="flex-shrink-0">{trailing}</span>}
            <span
              className="text-[var(--text-muted)] flex-shrink-0 transition-transform duration-200 ml-1"
              style={{ transform: open ? 'rotate(180deg)' : 'rotate(0deg)' }}
              aria-hidden
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <path d="m6 9 6 6 6-6" />
              </svg>
            </span>
          </>
        )}
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            key="body"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.25 }}
            className="overflow-hidden"
          >
            <div className="px-4 sm:px-6 pb-6 pt-1 overflow-x-auto lg:overflow-x-visible">
              {children}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
