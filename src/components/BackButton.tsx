'use client'

import { useRouter } from 'next/navigation'
import { useLang } from './LanguageContext'
import { T } from '@/lib/i18n'

interface BackButtonProps {
  /**
   * Custom handler. When provided it fully replaces navigation — used where
   * "back" means an in-page state change (e.g. resetting the divination form)
   * rather than a route change.
   */
  onClick?: () => void
  /**
   * Where to go. If omitted, falls back to browser history (router.back()),
   * and to `fallbackHref` when there is no history to go back to.
   */
  href?: string
  /** Used only when `href` is omitted and history navigation isn't possible. */
  fallbackHref?: string
  /** Override the default localized "Back" label. */
  label?: string
  /** Visual appearance style — defaults to Plan A ('minimal' frameless serif). */
  variant?: 'minimal' | 'pill' | 'subtle' | 'default'
  /**
   * Pin to the top-left corner of the viewport instead of rendering inline.
   */
  fixed?: boolean
  className?: string
}

/**
 * Universal minimalist oriental back button (Plan A).
 * Always anchored top-left on inner pages: quiet serif text at rest,
 * revealing a soft gold tint and gentle leftward arrow slide on hover.
 */
export default function BackButton({
  onClick,
  href,
  fallbackHref = '/',
  label,
  variant = 'minimal',
  fixed = false,
  className = '',
}: BackButtonProps) {
  const router = useRouter()
  const { lang } = useLang()

  const handleClick = () => {
    if (onClick) {
      onClick()
      return
    }
    if (href) {
      router.push(href)
      return
    }
    // Prefer real history; fall back to a safe destination on a fresh load
    // (e.g. the page was opened directly via a shared link or new tab).
    if (typeof window !== 'undefined' && window.history.length > 1) {
      router.back()
    } else {
      router.push(fallbackHref)
    }
  }

  const text = label ?? T(lang, '返回', 'Back')

  let baseStyle =
    'group inline-flex items-center gap-1.5 text-[13px] font-serif transition-all min-h-[34px] select-none cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-gold/70'

  if (variant === 'pill') {
    baseStyle +=
      ' px-3 py-1 rounded-full border border-gold/25 bg-surface/80 text-foreground/75 hover:border-gold/50 hover:text-gold hover:bg-gold/10 active:scale-[0.98]'
  } else {
    // Plan A canonical style ('minimal', 'subtle', 'default'): frameless quiet serif
    baseStyle +=
      ' px-2 py-1 -ml-2 rounded-lg text-[var(--text-muted)] hover:text-[var(--gold)] hover:bg-gold/10 active:scale-[0.98]'
  }

  const fixedStyle = fixed ? 'fixed top-20 left-3 sm:left-4 z-40' : ''

  return (
    <button
      type="button"
      onClick={handleClick}
      aria-label={text}
      className={`${baseStyle} ${fixedStyle} ${className}`}
    >
      <span
        aria-hidden="true"
        className="text-sm leading-none font-sans transition-transform duration-150 group-hover:-translate-x-0.5"
      >
        ←
      </span>
      <span>{text}</span>
    </button>
  )
}
