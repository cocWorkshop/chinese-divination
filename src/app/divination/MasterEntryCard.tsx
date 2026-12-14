'use client'

import React, { useState } from 'react'
import { useRouter } from 'next/navigation'
import { motion, AnimatePresence } from 'framer-motion'
import { useLang } from '@/components/LanguageContext'
import { useMasterChatActions } from '@/components/master/MasterChatContext'
import { ChevronDownIcon, MasterXuanIcon } from '@/components/DivinationIcons'
import { T } from '@/lib/i18n'
import {
  getMasterQuickPrompts,
  handleMasterEntryAction,
  type QuickPrompt,
} from './masterEntryConfig'

const PROMPT_THEMES: Record<QuickPrompt['theme'], { bg: string; border: string; text: string; dot: string; hover: string }> = {
  gold: {
    bg: 'bg-amber-500/10 dark:bg-[rgba(212,168,83,0.08)]',
    border: 'border-amber-600/30 dark:border-[rgba(212,168,83,0.25)]',
    text: 'text-[#92600a] dark:text-[#e8c66e]',
    dot: 'text-[#b45309] dark:text-[rgba(212,168,83,0.9)]',
    hover: 'hover:bg-amber-500/20 dark:hover:bg-[rgba(212,168,83,0.18)] hover:border-amber-600/50 dark:hover:border-[rgba(212,168,83,0.5)]',
  },
  azure: {
    bg: 'bg-sky-500/10 dark:bg-[rgba(56,189,248,0.07)]',
    border: 'border-sky-600/30 dark:border-[rgba(56,189,248,0.22)]',
    text: 'text-[#0369a1] dark:text-[#7dd3fc]',
    dot: 'text-[#0284c7] dark:text-[#38bdf8]',
    hover: 'hover:bg-sky-500/20 dark:hover:bg-[rgba(56,189,248,0.16)] hover:border-sky-600/50 dark:hover:border-[rgba(56,189,248,0.45)]',
  },
  jade: {
    bg: 'bg-emerald-500/10 dark:bg-[rgba(52,211,153,0.07)]',
    border: 'border-emerald-600/30 dark:border-[rgba(52,211,153,0.22)]',
    text: 'text-[#047857] dark:text-[#6ee7b7]',
    dot: 'text-[#059669] dark:text-[#34d399]',
    hover: 'hover:bg-emerald-500/20 dark:hover:bg-[rgba(52,211,153,0.16)] hover:border-emerald-600/50 dark:hover:border-[rgba(52,211,153,0.45)]',
  },
  rose: {
    bg: 'bg-rose-500/10 dark:bg-[rgba(244,114,182,0.07)]',
    border: 'border-rose-600/30 dark:border-[rgba(244,114,182,0.22)]',
    text: 'text-[#be123c] dark:text-[#f472b6]',
    dot: 'text-[#e11d48] dark:text-[#f472b6]',
    hover: 'hover:bg-rose-500/20 dark:hover:bg-[rgba(244,114,182,0.16)] hover:border-rose-600/50 dark:hover:border-[rgba(244,114,182,0.45)]',
  },
  amber: {
    bg: 'bg-amber-600/10 dark:bg-[rgba(251,191,36,0.07)]',
    border: 'border-amber-700/30 dark:border-[rgba(251,191,36,0.22)]',
    text: 'text-[#b45309] dark:text-[#fcd34d]',
    dot: 'text-[#d97706] dark:text-[#fbbf24]',
    hover: 'hover:bg-amber-600/20 dark:hover:bg-[rgba(251,191,36,0.16)] hover:border-amber-700/50 dark:hover:border-[rgba(251,191,36,0.45)]',
  },
  purple: {
    bg: 'bg-purple-500/10 dark:bg-[rgba(167,139,250,0.07)]',
    border: 'border-purple-600/30 dark:border-[rgba(167,139,250,0.22)]',
    text: 'text-[#6d28d9] dark:text-[#c4b5fd]',
    dot: 'text-[#7c3aed] dark:text-[#a78bfa]',
    hover: 'hover:bg-purple-500/20 dark:hover:bg-[rgba(167,139,250,0.16)] hover:border-purple-600/50 dark:hover:border-[rgba(167,139,250,0.45)]',
  },
  teal: {
    bg: 'bg-teal-500/10 dark:bg-[rgba(20,184,166,0.07)]',
    border: 'border-teal-600/30 dark:border-[rgba(20,184,166,0.22)]',
    text: 'text-[#0f766e] dark:text-[#5eead4]',
    dot: 'text-[#0d9488] dark:text-[#2dd4bf]',
    hover: 'hover:bg-teal-500/20 dark:hover:bg-[rgba(20,184,166,0.16)] hover:border-teal-600/50 dark:hover:border-[rgba(20,184,166,0.45)]',
  },
  indigo: {
    bg: 'bg-indigo-500/10 dark:bg-[rgba(129,140,248,0.07)]',
    border: 'border-indigo-600/30 dark:border-[rgba(129,140,248,0.22)]',
    text: 'text-[#4338ca] dark:text-[#a5b4fc]',
    dot: 'text-[#4f46e5] dark:text-[#818cf8]',
    hover: 'hover:bg-indigo-500/20 dark:hover:bg-[rgba(129,140,248,0.16)] hover:border-indigo-600/50 dark:hover:border-[rgba(129,140,248,0.45)]',
  },
}

interface MasterEntryCardProps {
  presetsExpanded?: boolean
  onTogglePresets?: (expanded: boolean) => void
}

export default function MasterEntryCard({
  presetsExpanded: controlledPresetsExpanded,
  onTogglePresets,
}: MasterEntryCardProps = {}) {
  const { lang } = useLang()
  const router = useRouter()
  const {
    enabled: masterEnabled,
    setShape: setMasterShape,
    sendMessage,
    startNewSession,
  } = useMasterChatActions()
  const [query, setQuery] = useState('')
  const [showPresets, setShowPresets] = useState(false)
  const isPresetsOpen = controlledPresetsExpanded !== undefined ? controlledPresetsExpanded : showPresets

  const togglePresets = () => {
    const next = !isPresetsOpen
    setShowPresets(next)
    onTogglePresets?.(next)
  }

  const quickPrompts = getMasterQuickPrompts(lang)

  const handleAction = async (promptText?: string) => {
    await handleMasterEntryAction({
      masterEnabled,
      prompt: promptText,
      routerPush: (url) => router.push(url),
      setShape: setMasterShape,
      sendMessage,
      startNewSession,
    })
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    handleAction(query.trim() || undefined)
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className="max-w-4xl mx-auto w-full"
    >
      <div className="oriental-sanctuary-card px-3.5 py-2.5 sm:px-4 sm:py-3 relative overflow-hidden">
        {/* Quiet single-layer command bar */}
        <form onSubmit={handleSubmit} className="relative z-10">
          <div className="flex items-center gap-2 sm:gap-3">
            <MasterXuanIcon size={20} className="shrink-0 ml-1" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={T(
                lang,
                '心有疑問，直接問玄機大師…',
                'Ask Master Xuanji what is on your mind...',
              )}
              className="flex-1 min-w-0 bg-transparent px-2 py-1.5 text-xs sm:text-sm text-foreground/90 placeholder:text-foreground/40 focus:outline-none font-serif"
            />

            <button
              type="button"
              onClick={togglePresets}
              className="w-9 h-9 rounded-xl flex items-center justify-center text-foreground/45 hover:text-gold hover:bg-gold/10 transition-colors cursor-pointer shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-gold/70"
              title={isPresetsOpen ? T(lang, '收起預設方向', 'Collapse presets') : T(lang, '展開預設方向', 'Expand presets')}
              aria-label={isPresetsOpen ? T(lang, '收起預設方向', 'Collapse presets') : T(lang, '展開預設方向', 'Expand presets')}
              aria-expanded={isPresetsOpen}
            >
              <ChevronDownIcon
                size={15}
                className={`transition-transform duration-200 ${isPresetsOpen ? 'rotate-180' : ''}`}
              />
            </button>

            <button
              type="submit"
              className="px-4 sm:px-5 py-2 rounded-xl font-serif text-xs sm:text-sm tracking-wider font-medium transition-all duration-200 flex items-center justify-center cursor-pointer shrink-0 bg-[#2d1f0e] text-[#faf8f0] hover:bg-[#3f2c15] dark:bg-[#d4a853] dark:text-[#181105] dark:hover:brightness-105 focus:outline-none focus-visible:ring-2 focus-visible:ring-gold/80"
            >
              <span>{T(lang, '請教大師', 'Ask Master')}</span>
            </button>
          </div>

          {/* Expandable 8 presets container */}
          <AnimatePresence initial={false}>
            {isPresetsOpen && (
              <motion.div
                key="presets"
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.25 }}
                className="overflow-hidden"
              >
                <div className="pt-3 border-t border-gold/15 mt-2.5 grid grid-cols-2 sm:grid-cols-4 gap-1.5 sm:gap-2">
                  {quickPrompts.map((item) => {
                    const style = PROMPT_THEMES[item.theme] || PROMPT_THEMES.gold
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => handleAction(item.prompt)}
                        className={`w-full inline-flex items-center justify-center gap-1 sm:gap-1.5 text-[11px] sm:text-xs px-2 py-1.5 rounded-lg transition-all duration-200 cursor-pointer font-serif border truncate ${style.bg} ${style.border} ${style.text} ${style.hover}`}
                      >
                        <span className={`${style.dot} text-[10px] shrink-0`}>✦</span>
                        <span className="truncate">{item.label}</span>
                      </button>
                    )
                  })}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </form>
      </div>
    </motion.div>
  )
}
