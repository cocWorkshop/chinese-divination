'use client'

import { useState, useEffect, useMemo } from 'react'
import { useSession } from 'next-auth/react'
import Link from 'next/link'
import { motion, useReducedMotion } from 'framer-motion'
import { useLang } from '@/components/LanguageContext'
import { DivinationIcon } from '@/components/DivinationIcons'
import DailyAlmanacCard from '@/components/almanac/DailyAlmanacCard'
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
      { id: 'section-hero', ariaLabel: T(lang, '首頁與今日黃曆', 'Home & Almanac') },
      { id: 'section-arts', ariaLabel: T(lang, '占卜術數', 'Divination Systems') },
      { id: 'section-master', ariaLabel: T(lang, '玄機大師', 'Master Xuanji') },
    ],
    [lang],
  )

  // Core 6 divination portals
  const divinationPortals = [
    {
      id: 'bazi',
      name: T(lang, '四柱八字', 'BaZi Destiny'),
      tag: T(lang, '本命格局 · 十年大運', 'Natal Chart & Decades'),
      desc: T(
        lang,
        '依年月日時排定四柱干支，洞悉先天格局、喜用五行、十年大運流轉與流年吉凶。',
        'Four Pillars of Destiny charting your five elements, decade fate cycles, and annual fortunes.',
      ),
      highlights: T(
        lang,
        ['四柱排盤', '胎命身三垣', '十年大運', '流年精批'],
        ['Four Pillars', 'Three Palaces', '10-Yr Da Yun', 'Annual Fortunes'],
      ),
      href: '/divination/bazi',
      btnText: T(lang, '起盤推演', 'Chart Destiny'),
    },
    {
      id: 'ziwei',
      name: T(lang, '紫微斗數', 'Zi Wei Dou Shu'),
      tag: T(lang, '帝王之術 · 十二宮盤', 'Imperial Astrology'),
      desc: T(
        lang,
        '以紫微星群佈列命身十二宮，詳參十四主星、四化飛星與大限流年氣運吉凶。',
        'Map your 12 life palaces, 14 major celestial stars, and four transformations with pinpoint precision.',
      ),
      highlights: T(
        lang,
        ['命身十二宮', '十四主星', '四化飛星', '大限流年'],
        ['12 Palaces', 'Major Stars', 'Four Transformations', 'Life Periods'],
      ),
      href: '/divination/ziwei',
      btnText: T(lang, '探索命盤', 'Explore Stars'),
    },
    {
      id: 'liuyao',
      name: T(lang, '六爻神課', 'Liu Yao Oracle'),
      tag: T(lang, '一事一占 · 當下決疑', 'Immediate Resolution'),
      desc: T(
        lang,
        '漢代京房易納甲之法，銅錢六搖成卦。針對事業晉升、求財投資、婚戀取捨等具體疑難。',
        'Classical King Fang coin casting oracle. Instant, precise situational guidance for critical dilemmas.',
      ),
      highlights: T(
        lang,
        ['銅錢搖卦', '世應生克', '六親六神', '精準應期'],
        ['Coin Oracle', 'Host & Guest', 'Six Relatives', 'Exact Timing'],
      ),
      href: '/divination/liuyao',
      btnText: T(lang, '即刻起卦', 'Cast Oracle'),
    },
    {
      id: 'qimen',
      name: T(lang, '奇門遁甲', 'Qi Men Dun Jia'),
      tag: T(lang, '時空運籌 · 出行擇吉', 'Spatial Strategy'),
      desc: T(
        lang,
        '三奇六儀、八門九星排盤演局。用於商務談判、出行出差、方位擇吉與空間制勝。',
        'Ancient spatial strategy system mapping celestial gates and stars to choose optimal timing and direction.',
      ),
      highlights: T(
        lang,
        ['九星八門', '三奇六儀', '方位吉凶', '出行擇吉'],
        ['Nine Stars', 'Eight Gates', 'Directions', 'Timing Selection'],
      ),
      href: '/divination/qimen',
      btnText: T(lang, '演局擇吉', 'Plan Strategy'),
    },
    {
      id: 'meihua',
      name: T(lang, '梅花易數', 'Mei Hua Yi Shu'),
      tag: T(lang, '觸機起卦 · 心易自通', 'Synchronicity Oracle'),
      desc: T(
        lang,
        '宋代邵康節先生所創，觀物聽聲、靈機觸動即成一卦，體用生克直斷事態成敗。',
        'Shao Yong’s intuitive synchronicity divination. Transform any real-world sign into instant clarity.',
      ),
      highlights: T(
        lang,
        ['物象起卦', '體用生克', '事應吉凶', '靈動敏捷'],
        ['Sign Triggered', 'Body & Use', 'Outcome Insight', 'Nimble Oracle'],
      ),
      href: '/divination/meihua',
      btnText: T(lang, '感應起卦', 'Trigger Oracle'),
    },
    {
      id: 'fengshui',
      name: T(lang, '環境風水', 'Feng Shui Harmony'),
      tag: T(lang, '藏風聚氣 · 宅運調和', 'Environmental Flow'),
      desc: T(
        lang,
        '巒頭形勢與九宮飛星理氣合參，診斷住宅辦公氣場吉凶，佈局旺財旺運安康格局。',
        'Analyze environmental Qi, Nine Flying Stars, and spatial layouts to harmonize wealth and well-being.',
      ),
      highlights: T(
        lang,
        ['巒頭形勢', '九宮飛星', '煞氣化解', '財位佈局'],
        ['Landform Qi', 'Flying Stars', 'Remedies', 'Wealth Positions'],
      ),
      href: '/divination/fengshui',
      btnText: T(lang, '佈局宅運', 'Harmonize Space'),
    },
  ]

  return (
    <div className="flex-1 text-foreground selection:bg-gold/20 selection:text-gold-light relative overflow-x-clip">
      {/* Desktop right-edge dot-only partition indicator rail */}
      <SectionNavRail partitions={partitions} />

      {/* ─── Page 1: Brand Hero + Daily Almanac ─── */}
      <section
        id="section-hero"
        className="relative min-h-[calc(100vh-4rem)] flex flex-col items-center justify-center overflow-hidden px-4 pt-8 pb-14 sm:pt-12 sm:pb-16"
      >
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
          <div className="w-full max-w-5xl mx-auto flex flex-col items-center">
            <div className="text-center max-w-4xl mx-auto w-full mb-7 sm:mb-9">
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

              <motion.div
                initial={prefersReducedMotion ? false : { opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.85, ease: [0.16, 1, 0.3, 1] }}
              >
                <h1
                  className="text-5xl sm:text-6xl md:text-7xl font-serif text-gold tracking-wider mb-2 select-none"
                  style={{
                    textShadow: '0 0 45px rgba(212,168,83,0.3)',
                  }}
                >
                  玄機
                </h1>
                <p className="text-xs sm:text-sm uppercase tracking-[0.35em] text-gold/70 font-sans font-light">
                  XuanJi
                </p>
              </motion.div>
            </div>

            {/* Daily Almanac Card inside Page 1 (shared with /divination) */}
            <motion.div
              initial={prefersReducedMotion ? false : { opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.85, delay: 0.12, ease: [0.16, 1, 0.3, 1] }}
              className="w-full"
            >
              <DailyAlmanacCard lang={lang} />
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
                <div className="flex items-center justify-between mb-3.5">
                  <span className="transition-transform group-hover:scale-110">
                    <DivinationIcon type={p.id} size={36} className="text-gold" />
                  </span>
                  <span className="stamp-gold text-[10px] py-0.5 px-2.5 font-serif select-none">
                    {p.tag}
                  </span>
                </div>

                <h3 className="text-xl font-serif font-medium text-foreground group-hover:text-gold-light transition-colors mb-2">
                  {p.name}
                </h3>

                <p className="text-xs text-foreground/60 leading-relaxed font-light mb-4 min-h-[2.5rem]">
                  {p.desc}
                </p>

                <div className="flex flex-wrap gap-1.5 mb-6">
                  {p.highlights.map((h, i) => (
                    <span
                      key={i}
                      className="px-2.5 py-0.5 rounded-full text-[10px] bg-foreground/[0.04] border border-gold/15 text-foreground/70 font-serif"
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
