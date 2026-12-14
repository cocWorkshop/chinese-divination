'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { motion, AnimatePresence } from 'framer-motion'
import { useLang } from '@/components/LanguageContext'
import { useMasterChat } from '@/components/master/MasterChatContext'
import { DivinationIcon } from '@/components/DivinationIcons'
import DailyAlmanacCard from '@/components/almanac/DailyAlmanacCard'
import MasterEntryCard from './MasterEntryCard'
import { T } from '@/lib/i18n'

interface VisibilityItem {
  type: string
  visible: boolean
  order: number
}

const serviceMap: Record<string, { twName: string; enName: string; twDesc: string; enDesc: string }> = {
  bazi: { twName: '八字命理', enName: 'BaZi (Four Pillars)', twDesc: '以生辰八字為基礎，分析命主的命運走向、性格特點、事業財運與婚姻', enDesc: 'Analyze destiny through birth date and time — career, wealth, relationships and personality' },
  liuyao: { twName: '六爻占卜', enName: 'Liu Yao Divination', twDesc: '以銅錢搖卦起六爻，配合六親、世應、用神，精準斷事吉凶', enDesc: 'Cast hexagrams with coins, analyze six lines with six relatives for precise event prediction' },
  iching: { twName: '易經占卜', enName: 'I Ching Oracle', twDesc: '通過六十四卦解讀當下疑惑，洞察事物發展趨勢，指引前行方向', enDesc: 'Consult the 64 hexagrams for insight on current situations and future trends' },
  ziwei: { twName: '紫微斗數', enName: 'Zi Wei Dou Shu', twDesc: '以出生時間排列星盤，分析十二宮位，全面揭示人生各方面的吉凶', enDesc: 'Birth chart of stars across 12 palaces — a comprehensive life analysis system' },
  qimen: { twName: '奇門遁甲', enName: 'Qi Men Dun Jia', twDesc: '古代最高級預測術，用於擇時、選地、謀事，把握最佳時機', enDesc: 'Advanced divination for timing decisions, choosing directions, and strategic planning' },
  fengshui: { twName: '風水佈局', enName: 'Feng Shui', twDesc: '分析居所風水格局，優化環境氣場，助旺家宅運勢與健康財運', enDesc: 'Analyze your home or office layout to optimize energy flow and improve luck' },
  meihua: { twName: '梅花易數', enName: 'Plum Blossom', twDesc: '以數起卦，體用生克，精準預測具體事項', enDesc: 'Plum Blossom numerology for precise event prediction' },
}

// Default visible order & costs matching /api/divination/visibility so all 6 cards
// paint at t=0 with zero layout shift, then silently reconcile with admin settings.
const DEFAULT_VISIBLE_ORDER = ['bazi', 'ziwei', 'liuyao', 'qimen', 'fengshui', 'meihua'] as const
const DEFAULT_COSTS: Record<string, number> = {
  bazi: 5,
  ziwei: 5,
  liuyao: 3,
  qimen: 5,
  fengshui: 3,
  meihua: 3,
  iching: 3,
}

// Map visibility type keys to route ids
const routeIdMap: Record<string, string> = {}
const getRouteId = (type: string) => routeIdMap[type] || type

const DEFAULT_SERVICES = DEFAULT_VISIBLE_ORDER.map((type) => ({
  id: getRouteId(type),
  ...serviceMap[type],
}))

export default function DivinationPage() {
  const { lang } = useLang()
  const { shape } = useMasterChat()
  const isExpanded = shape === 'expanded'
  const [presetsExpanded, setPresetsExpanded] = useState(false)
  const [visibleServices, setVisibleServices] = useState(DEFAULT_SERVICES)
  const [costs, setCosts] = useState<Record<string, number>>(DEFAULT_COSTS)

  useEffect(() => {
    let cancelled = false
    fetch('/api/divination/visibility')
      .then(r => (r.ok ? r.json() : null))
      .then((items: (VisibilityItem & { cost?: number })[] | null) => {
        if (cancelled || !Array.isArray(items)) return
        const costMap: Record<string, number> = { ...DEFAULT_COSTS }
        items.forEach(item => { if (item.cost != null) costMap[item.type] = item.cost })
        setCosts(costMap)
        const ordered = items
          .filter(item => item.visible && serviceMap[item.type])
          .sort((a, b) => a.order - b.order)
          .map(item => ({
            id: getRouteId(item.type),
            ...serviceMap[item.type],
          }))
        if (ordered.length > 0) setVisibleServices(ordered)
      })
      .catch(() => {
        // Keep immediate default services on transient network error
      })
    return () => { cancelled = true }
  }, [])

  return (
    <div className={`relative flex-1 flex flex-col min-h-[calc(100vh-4rem)] ${isExpanded ? 'lg:min-h-0' : 'overflow-y-auto'}`}>
      {/* Unified Sanctuary Workspace: Frameless Almanac Header + 6 Oracle Cards + Quiet Master Bar */}
      <div className={`relative z-10 flex-1 flex flex-col justify-center px-4 sm:px-6 max-w-4xl mx-auto w-full ${isExpanded ? 'py-6 sm:py-8' : 'py-8 sm:py-12'}`}>
        <AnimatePresence mode="wait">
          <motion.div
            key="services-grid"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
            className="w-full flex flex-col"
          >
            {/* 1. Frameless Typographic Daily Almanac & Personal Flow Header */}
            <DailyAlmanacCard
              lang={lang}
              variant="header"
              stacked={isExpanded}
              className="mb-8 sm:mb-10"
            />

            {/* 2. Oracle Cards Grid: Balanced Icons, 2-Line Descriptions, Unified Card Surface */}
            <div
              className={`w-full grid transition-all duration-300 ease-out gap-4 sm:gap-5 ${
                isExpanded ? 'grid-cols-2' : 'grid-cols-2 lg:grid-cols-3'
              }`}
            >
              {visibleServices.map((svc) => (
                <div key={svc.id}>
                  <Link
                    href={`/divination/${svc.id}`}
                    className="oriental-sanctuary-card oriental-sanctuary-card-interactive h-full w-full text-left flex flex-col justify-between p-4 sm:p-5 group cursor-pointer relative overflow-hidden"
                  >
                    {svc.id === 'bazi' && (
                      <span
                        title={T(lang, '常叩', 'Popular')}
                        aria-label={T(lang, '常叩', 'Popular')}
                        className="absolute top-3.5 right-3.5 inline-flex items-center justify-center w-6 h-6 rounded-full border border-gold/25 bg-gold/10 text-gold"
                      >
                        <svg
                          width="13"
                          height="13"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="1.9"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          aria-hidden="true"
                        >
                          <path d="M12 3c2.4 3 4.8 5.4 4.8 9a4.8 4.8 0 1 1-9.6 0c0-2 .9-3.9 2.1-5.4.3 1.4 1 2.2 1.9 2.7-.2-2.1.1-4.3.8-6.3z" />
                        </svg>
                      </span>
                    )}
                    <div>
                      <div className="transition-transform duration-300 group-hover:scale-105 flex items-center justify-start text-xl sm:text-2xl mb-2">
                        <DivinationIcon type={svc.id} size={26} className="text-xl sm:text-2xl" />
                      </div>
                      <h2 className="text-sm sm:text-base font-serif font-medium text-foreground/95 group-hover:text-gold transition-colors truncate sm:overflow-visible">
                        {T(lang, svc.twName, svc.enName)}
                      </h2>
                      <p className="text-[11px] sm:text-xs text-foreground/60 font-light mt-1.5 line-clamp-2 min-h-[2.25rem] leading-relaxed">
                        {T(lang, svc.twDesc, svc.enDesc)}
                      </p>
                    </div>
                    <div className="border-t border-gold/10 pt-2.5 mt-3 flex items-center justify-between text-[11px] sm:text-xs">
                      {costs[svc.id] != null ? (
                        <span className="text-amber-700/85 dark:text-amber-300/80 font-serif select-none">
                          ✧ {costs[svc.id]} {T(lang, '機緣', 'Karma')}
                        </span>
                      ) : (
                        <span />
                      )}
                      <span className="text-gold font-serif flex items-center gap-1 group-hover:translate-x-0.5 transition-transform">
                        <span>{T(lang, '入局', 'Inquire')}</span>
                        <span>→</span>
                      </span>
                    </div>
                  </Link>
                </div>
              ))}
            </div>

            {/* 3. Master Xuanji Single-Layer Consultation Bar (integrated cleanly below cards) */}
            {!isExpanded && (
              <div className="mt-9 sm:mt-11">
                <MasterEntryCard
                  presetsExpanded={presetsExpanded}
                  onTogglePresets={setPresetsExpanded}
                />
              </div>
            )}
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  )
}
