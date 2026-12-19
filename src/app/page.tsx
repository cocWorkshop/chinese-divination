'use client'

import { useState, useEffect, useMemo } from 'react'
import { useSession } from 'next-auth/react'
import Link from 'next/link'
import { motion, useReducedMotion } from 'framer-motion'
import { useLang } from '@/components/LanguageContext'
import { DivinationIcon } from '@/components/DivinationIcons'
import PerpetualAlmanacSection from '@/components/almanac/PerpetualAlmanacSection'
import HomeMasterChatCard from '@/components/home/HomeMasterChatCard'
import Footer from '@/components/Footer'
import {
  ScrollSection,
  HeroParallax,
  SectionNavRail,
  ScrollDownCue,
  useMagneticPageSnap,
  type NavPartition,
} from '@/components/home/ScrollSection'
import { T } from '@/lib/i18n'
import { DIVINATION_SERVICE_CATALOG, type DivinationServiceId } from '@/lib/divination/serviceCatalog'

const PAGE_SECTION_IDS = ['section-hero', 'section-arts', 'section-master'] as const

export default function HomePage() {
  const { lang } = useLang()
  const { data: session } = useSession()
  const prefersReducedMotion = useReducedMotion()
  const [userRealm, setUserRealm] = useState<string | null>(null)

  useMagneticPageSnap(PAGE_SECTION_IDS)

  useEffect(() => {
    if (!session?.user) {
      setUserRealm(null)
      return
    }
    const controller = new AbortController()
    fetch('/api/user/growth', { signal: controller.signal })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.currentRealm?.name) {
          setUserRealm(
            T(
              lang,
              data.currentRealm.name['zh-TW'] || data.currentRealm.name.zh,
              data.currentRealm.name.en,
            ),
          )
        }
      })
      .catch(() => {})

    return () => controller.abort()
  }, [session, lang])

  // Desktop dot-only partition navigation rail (3 pages)
  const partitions: NavPartition[] = useMemo(
    () => [
      { id: 'section-hero', ariaLabel: T(lang, '萬年曆與今日天機卦', 'Perpetual Almanac & Hexagram') },
      { id: 'section-arts', ariaLabel: T(lang, '占卜術數', 'Divination Systems') },
      { id: 'section-master', ariaLabel: T(lang, '玄機', 'XuanJi') },
    ],
    [lang],
  )

  // Core 6 divination portals — titles & descriptions strictly mirror `/divination`
  // via DIVINATION_SERVICE_CATALOG; homepage-only tags, highlights & button labels preserved.
  const portalMeta: ReadonlyArray<{
    id: DivinationServiceId
    tag: string
    highlights: string[]
    href: string
    btnText: string
  }> = [
    {
      id: 'bazi',
      tag: T(lang, '本命格局 · 十年大運', 'Natal Chart & Decades'),
      highlights: T(
        lang,
        ['四柱排盤', '胎命身三垣', '十年大運', '流年精批'],
        ['4 Pillars', '3 Palaces', 'Da Yun', 'Annual'],
      ),
      href: '/divination/bazi',
      btnText: T(lang, '起盤推演', 'Chart Destiny'),
    },
    {
      id: 'ziwei',
      tag: T(lang, '帝王之術 · 十二宮盤', 'Imperial Astrology'),
      highlights: T(
        lang,
        ['命身十二宮', '十四主星', '四化飛星', '大限流年'],
        ['12 Palaces', '14 Stars', 'Si Hua', 'Cycles'],
      ),
      href: '/divination/ziwei',
      btnText: T(lang, '探索命盤', 'Explore Stars'),
    },
    {
      id: 'liuyao',
      tag: T(lang, '一事一占 · 當下決疑', 'Immediate Resolution'),
      highlights: T(
        lang,
        ['銅錢搖卦', '世應生克', '六親六神', '精準應期'],
        ['3 Coins', 'Host/Guest', '6 Relatives', 'Timing'],
      ),
      href: '/divination/liuyao',
      btnText: T(lang, '即刻起卦', 'Cast Oracle'),
    },
    {
      id: 'qimen',
      tag: T(lang, '時空運籌 · 出行擇吉', 'Spatial Strategy'),
      highlights: T(
        lang,
        ['九星八門', '三奇六儀', '方位吉凶', '出行擇吉'],
        ['9 Stars', '8 Gates', 'Directions', 'Timing'],
      ),
      href: '/divination/qimen',
      btnText: T(lang, '演局擇吉', 'Plan Strategy'),
    },
    {
      id: 'meihua',
      tag: T(lang, '觸機起卦 · 心易自通', 'Synchronicity Oracle'),
      highlights: T(
        lang,
        ['物象起卦', '體用生克', '事應吉凶', '靈動敏捷'],
        ['Omens', 'Body/Use', 'Outcomes', 'Swift'],
      ),
      href: '/divination/meihua',
      btnText: T(lang, '感應起卦', 'Trigger Oracle'),
    },
    {
      id: 'fengshui',
      tag: T(lang, '藏風聚氣 · 宅運調和', 'Environmental Flow'),
      highlights: T(
        lang,
        ['巒頭形勢', '九宮飛星', '煞氣化解', '財位佈局'],
        ['Landform', '9 Stars', 'Remedies', 'Wealth'],
      ),
      href: '/divination/fengshui',
      btnText: T(lang, '佈局宅運', 'Harmonize Space'),
    },
  ]

  const divinationPortals = portalMeta.map((p) => {
    const canonical = DIVINATION_SERVICE_CATALOG[p.id]
    return {
      ...p,
      name: T(lang, canonical.twName, canonical.enName),
      desc: T(lang, canonical.twDesc, canonical.enDesc),
    }
  })

  return (
    <div className="flex-1 text-foreground selection:bg-gold/20 selection:text-gold-light relative overflow-x-clip">
      {/* Desktop right-edge dot-only partition indicator rail */}
      <SectionNavRail partitions={partitions} />

      {/* ─── Page 1: Unified Perpetual Almanac × Daily Oracle Hexagram Sanctuary ─── */}
      <section
        id="section-hero"
        className="relative min-h-[calc(100vh-4rem)] flex flex-col items-center justify-center overflow-hidden px-4 py-6 sm:py-8 pb-14 sm:pb-16"
      >
        <h1 className="sr-only">{T(lang, '中華占卜', 'Chinese Divination')}</h1>

        {/* Dynamic Concentric Armillary Sphere Orbits */}
        <div
          className="celestial-orbit w-[340px] h-[340px] sm:w-[540px] sm:h-[540px]"
          aria-hidden="true"
        />
        <div
          className="celestial-orbit w-[500px] h-[500px] sm:w-[780px] sm:h-[780px] opacity-40"
          style={{ animationDirection: 'reverse', animationDuration: '240s' }}
          aria-hidden="true"
        />

        <HeroParallax>
          <div className="w-full max-w-[1120px] mx-auto flex flex-col items-center">
            {session?.user && (
              <motion.div
                initial={prefersReducedMotion ? false : { opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                className="inline-flex items-center gap-2 px-3 py-1 mb-4 rounded-full text-xs text-gold/80 border border-gold/25 bg-gold/5 backdrop-blur-md"
              >
                <span className="w-1.5 h-1.5 rounded-full bg-gold animate-pulse" />
                <span>
                  {T(
                    lang,
                    `歡迎，${session.user.name || '朋友'}`,
                    `Welcome, ${session.user.name || 'Friend'}`,
                  )}
                </span>
                {userRealm && (
                  <>
                    <span className="text-gold/50">·</span>
                    <span className="text-gold font-serif">{userRealm}</span>
                  </>
                )}
                <Link
                  href="/divination"
                  className="text-gold underline ml-1 hover:text-gold-light font-serif"
                >
                  {T(lang, '開始占卜 →', 'Start Divination →')}
                </Link>
              </motion.div>
            )}

            {/* Plan A Dual-Chamber Perpetual Almanac × Daily Hexagram (fixed 1120×620 on desktop) */}
            <motion.div
              initial={prefersReducedMotion ? false : { opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.85, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
              className="w-full"
            >
              <PerpetualAlmanacSection lang={lang} />
            </motion.div>
          </div>
        </HeroParallax>

        {/* Minimal breathing downward arrow at bottom of Page 1 */}
        <ScrollDownCue
          targetId="section-arts"
          ariaLabel={T(lang, '向下瀏覽', 'Scroll down')}
        />
      </section>

      {/* ─── Page 2: Six Divination Cards (no external heading/subtitle) ─── */}
      <ScrollSection
        id="section-arts"
        nextSectionId="section-master"
        nextSectionAriaLabel={T(lang, '向下瀏覽', 'Scroll down')}
      >
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {divinationPortals.map((p, idx) => (
            <motion.div
              key={p.id}
              initial={prefersReducedMotion ? false : { opacity: 0, y: 28 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.15 }}
              transition={{
                duration: 0.55,
                delay: prefersReducedMotion ? 0 : idx * 0.06,
                ease: [0.22, 1, 0.36, 1],
              }}
              className="oriental-sanctuary-card oriental-sanctuary-card-interactive p-6 flex flex-col justify-between group"
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-3.5">
                  <span className="transition-transform group-hover:scale-110 shrink-0">
                    <DivinationIcon type={p.id} size={36} className="text-gold" />
                  </span>
                  <span className="stamp-gold text-[10px] py-0.5 px-2.5 font-serif select-none whitespace-nowrap shrink-0">
                    {p.tag}
                  </span>
                </div>

                <h3 className="text-xl font-serif font-medium text-foreground group-hover:text-gold-light transition-colors mb-2">
                  {p.name}
                </h3>

                <p className="text-xs text-foreground/60 leading-relaxed font-light mb-4 min-h-[2.5rem]">
                  {p.desc}
                </p>

                <div className="flex flex-nowrap items-center gap-1 mb-6">
                  {p.highlights.map((h, i) => (
                    <span
                      key={i}
                      className="flex-1 min-w-0 truncate text-center px-1 py-0.5 rounded-full text-[10px] leading-tight bg-foreground/[0.04] border border-gold/15 text-foreground/70 font-serif whitespace-nowrap"
                    >
                      {h}
                    </span>
                  ))}
                </div>
              </div>

              <Link
                href={p.href}
                className="w-full py-2.5 px-4 rounded-xl bg-gold/15 hover:bg-gradient-to-r hover:from-[#e5bf69] hover:via-[#f0d38c] hover:to-[#d4a853] text-gold hover:text-[#241807] font-serif font-medium text-xs text-center border border-gold/30 hover:border-[#c89b3c]/60 transition-all flex items-center justify-center gap-1.5 group-hover:gap-2.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-gold/70"
              >
                <span>{p.btnText}</span>
                <span className="transition-transform duration-300">→</span>
              </Link>
            </motion.div>
          ))}
        </div>
      </ScrollSection>

      {/* ─── Page 3: Xuanji Master Interactive Dialog + Integrated Footer (no extra scroll height) ─── */}
      <ScrollSection id="section-master" maxWidthClass="max-w-4xl" footer={<Footer inline />}>
        <HomeMasterChatCard lang={lang} isAuthenticated={Boolean(session?.user)} />
      </ScrollSection>
    </div>
  )
}
