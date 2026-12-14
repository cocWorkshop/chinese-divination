'use client'

import React from 'react'

/**
 * Unified Dual-Theme Color & Five-Element Iconography System
 * for all 7 divination result pages (BaZi, ZiWei, LiuYao, IChing, MeiHua, QiMen, FengShui).
 *
 * Light Mode (Dunhuang Warm Parchment #FAF8F0): deep mineral pigments (700/800) for high contrast.
 * Dark Mode (Tai Chi Void #0D0D12): luminous soft tones (200/300/400) for serene legibility.
 */

export function normalizeElement(el?: string | null): '木' | '火' | '土' | '金' | '水' | '' {
  if (!el) return ''
  const v = el.trim().toLowerCase()
  if (v === '木' || v === 'wood') return '木'
  if (v === '火' || v === 'fire') return '火'
  if (v === '土' || v === 'earth') return '土'
  if (v === '金' || v === 'metal') return '金'
  if (v === '水' || v === 'water') return '水'
  return ''
}

export const ELEMENT_TEXT: Record<string, string> = {
  木: 'text-emerald-700 dark:text-emerald-400',
  火: 'text-rose-700 dark:text-rose-400',
  土: 'text-amber-800 dark:text-amber-400',
  金: 'text-amber-700 dark:text-amber-200',
  水: 'text-sky-700 dark:text-sky-400',
  wood: 'text-emerald-700 dark:text-emerald-400',
  fire: 'text-rose-700 dark:text-rose-400',
  earth: 'text-amber-800 dark:text-amber-400',
  metal: 'text-amber-700 dark:text-amber-200',
  water: 'text-sky-700 dark:text-sky-400',
}

export const ELEMENT_BAR: Record<string, string> = {
  木: 'bg-emerald-600 dark:bg-emerald-400',
  火: 'bg-rose-600 dark:bg-rose-400',
  土: 'bg-amber-700 dark:bg-amber-400',
  金: 'bg-amber-600 dark:bg-amber-200',
  水: 'bg-sky-600 dark:bg-sky-400',
  wood: 'bg-emerald-600 dark:bg-emerald-400',
  fire: 'bg-rose-600 dark:bg-rose-400',
  earth: 'bg-amber-700 dark:bg-amber-400',
  metal: 'bg-amber-600 dark:bg-amber-200',
  water: 'bg-sky-600 dark:bg-sky-400',
}

export const ELEMENT_PILL: Record<string, string> = {
  木: 'bg-emerald-700/10 text-emerald-800 dark:bg-emerald-400/15 dark:text-emerald-300 border-emerald-700/20 dark:border-emerald-400/30',
  火: 'bg-rose-700/10 text-rose-800 dark:bg-rose-400/15 dark:text-rose-300 border-rose-700/20 dark:border-rose-400/30',
  土: 'bg-amber-800/10 text-amber-900 dark:bg-amber-400/15 dark:text-amber-300 border-amber-800/20 dark:border-amber-400/30',
  金: 'bg-amber-700/10 text-amber-800 dark:bg-amber-200/15 dark:text-amber-200 border-amber-700/25 dark:border-amber-200/30',
  水: 'bg-sky-700/10 text-sky-800 dark:bg-sky-400/15 dark:text-sky-300 border-sky-700/20 dark:border-sky-400/30',
  wood: 'bg-emerald-700/10 text-emerald-800 dark:bg-emerald-400/15 dark:text-emerald-300 border-emerald-700/20 dark:border-emerald-400/30',
  fire: 'bg-rose-700/10 text-rose-800 dark:bg-rose-400/15 dark:text-rose-300 border-rose-700/20 dark:border-rose-400/30',
  earth: 'bg-amber-800/10 text-amber-900 dark:bg-amber-400/15 dark:text-amber-300 border-amber-800/20 dark:border-amber-400/30',
  metal: 'bg-amber-700/10 text-amber-800 dark:bg-amber-200/15 dark:text-amber-200 border-amber-700/25 dark:border-amber-200/30',
  water: 'bg-sky-700/10 text-sky-800 dark:bg-sky-400/15 dark:text-sky-300 border-sky-700/20 dark:border-sky-400/30',
}

export const OUTCOME_BADGE: Record<string, string> = {
  大吉: 'text-emerald-800 dark:text-emerald-300 border-emerald-700/30 dark:border-emerald-400/35 bg-emerald-700/10 dark:bg-emerald-400/15',
  吉: 'text-emerald-700 dark:text-emerald-400 border-emerald-700/25 dark:border-emerald-400/30 bg-emerald-700/10 dark:bg-emerald-400/10',
  中: 'text-amber-800 dark:text-amber-300 border-amber-700/30 dark:border-amber-400/35 bg-amber-700/10 dark:bg-amber-400/15',
  小凶: 'text-orange-800 dark:text-orange-300 border-orange-700/30 dark:border-orange-400/35 bg-orange-700/10 dark:bg-orange-400/15',
  凶: 'text-rose-700 dark:text-rose-400 border-rose-700/30 dark:border-rose-400/35 bg-rose-700/10 dark:bg-rose-400/15',
  大凶: 'text-red-800 dark:text-red-400 border-red-700/35 dark:border-red-400/40 bg-red-700/10 dark:bg-red-400/15',
}

export const SIX_RELATIVE_TEXT: Record<string, string> = {
  父母: 'text-violet-700 dark:text-purple-400',
  兄弟: 'text-cyan-700 dark:text-cyan-400',
  子孙: 'text-emerald-700 dark:text-emerald-400',
  子孫: 'text-emerald-700 dark:text-emerald-400',
  妻财: 'text-amber-700 dark:text-amber-300',
  妻財: 'text-amber-700 dark:text-amber-300',
  官鬼: 'text-rose-700 dark:text-rose-400',
}

export const QIMEN_DOOR_PILL: Record<string, string> = {
  开门: 'bg-emerald-700/10 text-emerald-800 dark:bg-emerald-400/15 dark:text-emerald-300 border-emerald-700/25 dark:border-emerald-400/30',
  開門: 'bg-emerald-700/10 text-emerald-800 dark:bg-emerald-400/15 dark:text-emerald-300 border-emerald-700/25 dark:border-emerald-400/30',
  生门: 'bg-emerald-700/10 text-emerald-800 dark:bg-emerald-400/15 dark:text-emerald-300 border-emerald-700/25 dark:border-emerald-400/30',
  生門: 'bg-emerald-700/10 text-emerald-800 dark:bg-emerald-400/15 dark:text-emerald-300 border-emerald-700/25 dark:border-emerald-400/30',
  休门: 'bg-sky-700/10 text-sky-800 dark:bg-sky-400/15 dark:text-sky-300 border-sky-700/25 dark:border-sky-400/30',
  休門: 'bg-sky-700/10 text-sky-800 dark:bg-sky-400/15 dark:text-sky-300 border-sky-700/25 dark:border-sky-400/30',
  景门: 'bg-amber-700/10 text-amber-800 dark:bg-amber-400/15 dark:text-amber-300 border-amber-700/25 dark:border-amber-400/30',
  景門: 'bg-amber-700/10 text-amber-800 dark:bg-amber-400/15 dark:text-amber-300 border-amber-700/25 dark:border-amber-400/30',
  杜门: 'bg-orange-700/10 text-orange-800 dark:bg-orange-400/15 dark:text-orange-300 border-orange-700/25 dark:border-orange-400/30',
  杜門: 'bg-orange-700/10 text-orange-800 dark:bg-orange-400/15 dark:text-orange-300 border-orange-700/25 dark:border-orange-400/30',
  伤门: 'bg-rose-700/10 text-rose-800 dark:bg-rose-400/15 dark:text-rose-300 border-rose-700/25 dark:border-rose-400/30',
  傷門: 'bg-rose-700/10 text-rose-800 dark:bg-rose-400/15 dark:text-rose-300 border-rose-700/25 dark:border-rose-400/30',
  死门: 'bg-rose-700/10 text-rose-800 dark:bg-rose-400/15 dark:text-rose-300 border-rose-700/25 dark:border-rose-400/30',
  死門: 'bg-rose-700/10 text-rose-800 dark:bg-rose-400/15 dark:text-rose-300 border-rose-700/25 dark:border-rose-400/30',
  惊门: 'bg-rose-700/10 text-rose-800 dark:bg-rose-400/15 dark:text-rose-300 border-rose-700/25 dark:border-rose-400/30',
  驚門: 'bg-rose-700/10 text-rose-800 dark:bg-rose-400/15 dark:text-rose-300 border-rose-700/25 dark:border-rose-400/30',
}

export const QIMEN_DOOR_TEXT: Record<string, string> = {
  开门: 'text-emerald-700 dark:text-emerald-400',
  開門: 'text-emerald-700 dark:text-emerald-400',
  生门: 'text-emerald-700 dark:text-emerald-300',
  生門: 'text-emerald-700 dark:text-emerald-300',
  休门: 'text-sky-700 dark:text-sky-400',
  休門: 'text-sky-700 dark:text-sky-400',
  景门: 'text-amber-700 dark:text-amber-300',
  景門: 'text-amber-700 dark:text-amber-300',
  杜门: 'text-orange-700 dark:text-orange-400',
  杜門: 'text-orange-700 dark:text-orange-400',
  伤门: 'text-rose-700 dark:text-rose-400',
  傷門: 'text-rose-700 dark:text-rose-400',
  死门: 'text-rose-700 dark:text-rose-400',
  死門: 'text-rose-700 dark:text-rose-400',
  惊门: 'text-rose-700 dark:text-rose-300',
  驚門: 'text-rose-700 dark:text-rose-300',
}

export const QIMEN_DIVINITY_TEXT: Record<string, string> = {
  值符: 'text-amber-700 dark:text-amber-300',
  九天: 'text-sky-700 dark:text-sky-300',
  九地: 'text-emerald-700 dark:text-emerald-300',
  六合: 'text-teal-700 dark:text-cyan-300',
  太阴: 'text-violet-700 dark:text-purple-300',
  太陰: 'text-violet-700 dark:text-purple-300',
  螣蛇: 'text-orange-700 dark:text-orange-300',
  白虎: 'text-[var(--text-primary)]',
  玄武: 'text-slate-600 dark:text-slate-300',
}

export const TI_YONG_BADGE: Record<string, string> = {
  用生体: 'text-emerald-800 dark:text-emerald-300 border-emerald-700/30 dark:border-emerald-400/35 bg-emerald-700/10 dark:bg-emerald-400/15',
  用生體: 'text-emerald-800 dark:text-emerald-300 border-emerald-700/30 dark:border-emerald-400/35 bg-emerald-700/10 dark:bg-emerald-400/15',
  体克用: 'text-sky-800 dark:text-sky-300 border-sky-700/30 dark:border-sky-400/35 bg-sky-700/10 dark:bg-sky-400/15',
  體克用: 'text-sky-800 dark:text-sky-300 border-sky-700/30 dark:border-sky-400/35 bg-sky-700/10 dark:bg-sky-400/15',
  体用比和: 'text-amber-800 dark:text-amber-300 border-amber-700/30 dark:border-amber-400/35 bg-amber-700/10 dark:bg-amber-400/15',
  體用比和: 'text-amber-800 dark:text-amber-300 border-amber-700/30 dark:border-amber-400/35 bg-amber-700/10 dark:bg-amber-400/15',
  体生用: 'text-orange-800 dark:text-orange-300 border-orange-700/30 dark:border-orange-400/35 bg-orange-700/10 dark:bg-orange-400/15',
  體生用: 'text-orange-800 dark:text-orange-300 border-orange-700/30 dark:border-orange-400/35 bg-orange-700/10 dark:bg-orange-400/15',
  用克体: 'text-rose-800 dark:text-rose-300 border-rose-700/30 dark:border-rose-400/35 bg-rose-700/10 dark:bg-rose-400/15',
  用克體: 'text-rose-800 dark:text-rose-300 border-rose-700/30 dark:border-rose-400/35 bg-rose-700/10 dark:bg-rose-400/15',
}

export const LUCK_TAG_CLASS = {
  good: 'border-emerald-700/30 dark:border-emerald-400/40 bg-emerald-700/10 dark:bg-emerald-400/15 text-emerald-800 dark:text-emerald-300',
  bad: 'border-rose-700/30 dark:border-rose-400/40 bg-rose-700/10 dark:bg-rose-400/15 text-rose-800 dark:text-rose-300',
  neutral: 'border-gold/30 bg-gold/10 text-amber-800 dark:text-amber-300',
}

export { resolveLuckyColorStyle } from './luckyColorTheme'

/**
 * Clean Oriental line-art SVG icons for the Five Elements (木 / 火 / 土 / 金 / 水).
 * Zero emojis; sharp at 11px–20px across both Light & Dark Mode.
 */
export function FiveElementIcon({
  element,
  size = 13,
  className = '',
}: {
  element?: string | null
  size?: number
  className?: string
}) {
  const norm = normalizeElement(element)
  if (!norm) return null

  const common = {
    width: size,
    height: size,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.9,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    className: `inline-block flex-shrink-0 ${className}`,
    'aria-hidden': true,
  }

  switch (norm) {
    case '木':
      return (
        <svg {...common}>
          <path d="M12 21V9" />
          <path d="M12 13c-3.5 0-6-2.2-6-6 3.5 0 6 2.2 6 6z" />
          <path d="M12 10c3.2 0 5.5-2 5.5-5.5-3.2 0-5.5 2-5.5 5.5z" />
        </svg>
      )
    case '火':
      return (
        <svg {...common}>
          <path d="M12 3c2.5 3.2 5 5.6 5 9.2A5 5 0 1 1 7 12.2c0-2.1 1-4.1 2.2-5.6.3 1.5 1.1 2.4 2 2.9-.2-2.2.1-4.5.8-6.5z" />
        </svg>
      )
    case '土':
      return (
        <svg {...common}>
          <path d="M3 19h18" />
          <path d="M5 19l5.5-10 3.8 6.2 2.2-3.2L19 19" />
        </svg>
      )
    case '金':
      return (
        <svg {...common}>
          <polygon points="12 3 19 12 12 21 5 12 12 3" />
          <circle cx="12" cy="12" r="2" />
        </svg>
      )
    case '水':
      return (
        <svg {...common}>
          <path d="M12 3.5C9.2 7.5 6.5 10.6 6.5 14a5.5 5.5 0 0 0 11 0c0-3.4-2.7-6.5-5.5-10.5z" />
        </svg>
      )
  }
}
