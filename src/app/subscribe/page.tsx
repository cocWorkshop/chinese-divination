'use client'

import { useState, useEffect, Suspense } from 'react'
import { useSession } from 'next-auth/react'
import { useSearchParams } from 'next/navigation'
import { useLang } from '@/components/LanguageContext'
import { motion } from 'framer-motion'
import toast from 'react-hot-toast'
import { CREDIT_PACKS, type PackId } from '@/lib/creditPacks'
import { T } from '@/lib/i18n'
import BackButton from '@/components/BackButton'
import MysticalLoader from '@/components/MysticalLoader'

function SubscribeContent() {
  const { data: session } = useSession()
  const { lang } = useLang()
  const searchParams = useSearchParams()
  const [loadingPack, setLoadingPack] = useState<PackId | null>(null)
  const [credits, setCredits] = useState<number | null>(null)
  const [costs, setCosts] = useState<Record<string, number> | null>(null)
  const [loaded, setLoaded] = useState(false)

  const success = searchParams.get('success')
  const canceled = searchParams.get('canceled')
  const returnUrl = searchParams.get('returnUrl')

  useEffect(() => {
    if (session) {
      fetch('/api/credits')
        .then(r => r.json())
        .then(data => {
          if (data.credits !== undefined) setCredits(data.credits)
          if (data.costs) setCosts(data.costs)
          setLoaded(true)
        })
        .catch(() => { setLoaded(true) })
    }
  }, [session])

  const handlePurchase = async (packId: PackId) => {
    if (!session) {
      window.location.href = '/login'
      return
    }
    setLoadingPack(packId)
    try {
      const res = await fetch('/api/stripe/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ packId }),
      })
      const data = await res.json()
      if (data.url) {
        window.location.href = data.url
        return
      }
      toast.error(data.error || T(lang, '無法開啟付款頁面，請稍後再試。', 'Could not open the payment page. Please try again later.'))
    } catch {
      toast.error(T(lang, '無法連接付款服務，請檢查網路後再試。', 'Could not reach the payment service. Please check your connection and try again.'))
    }
    setLoadingPack(null)
  }

  const packs = Object.entries(CREDIT_PACKS) as [PackId, typeof CREDIT_PACKS[PackId]][]
  const baziCost = costs?.bazi ?? 5
  const meihuaCost = costs?.meihua ?? 3
  const masterCost = costs?.master ?? 1

  return (
    <div className="flex-1 pt-6 sm:pt-10 pb-16 px-4">
      <div className="max-w-4xl mx-auto">
        {/* 1. Unified Top-Left Minimal Back + Inline Header */}
        <header className="flex flex-wrap items-center gap-3 mb-6">
          <BackButton
            href={returnUrl || undefined}
            fallbackHref="/divination"
            label={returnUrl ? T(lang, '返回原處', 'Back') : undefined}
          />
          <span className="h-4 w-px bg-gold/25 shrink-0" aria-hidden="true" />
          <div className="flex items-baseline gap-3 flex-wrap">
            <h1 className="text-xl sm:text-2xl font-serif font-semibold tracking-wider text-gold">
              {T(lang, '機緣商店', 'Karma Store')}
            </h1>
            <span className="text-xs sm:text-sm font-serif text-foreground/60">
              {T(lang, '永久有效，隨取隨用', 'Never expires, use anytime')}
            </span>
          </div>
        </header>

        {/* 2. Slim Unified Balance & Cost Legend Strip */}
        {session && loaded && (credits !== null || costs) && (
          <motion.section
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, ease: 'easeOut' }}
            aria-label={T(lang, '機緣餘額與消耗說明', 'Karma balance and cost rates')}
            className="oriental-sanctuary-card px-5 py-4 mb-7 flex flex-wrap items-center justify-between gap-4 sm:gap-6"
          >
            {credits !== null && (
              <div className="flex items-baseline gap-2.5 whitespace-nowrap">
                <span className="text-xs font-serif text-foreground/60">
                  {T(lang, '現存機緣', 'Current Karma')}
                </span>
                <span className="text-2xl sm:text-[28px] font-serif font-bold text-gold leading-none tabular-nums">
                  {credits === 999 ? '∞' : credits}
                </span>
                {credits !== 999 && (
                  <span className="text-xs text-foreground/55">
                    {T(lang, '點', 'pts')}
                  </span>
                )}
              </div>
            )}

            <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs font-serif text-foreground/80">
              <span className="inline-flex items-baseline gap-1.5">
                <span>{T(lang, '八字 · 紫微 · 奇門', 'BaZi · ZiWei · QiMen')}</span>
                <strong className="font-mono text-gold font-semibold">
                  {baziCost}{T(lang, '點', ' pts')}
                </strong>
              </span>
              <span className="hidden sm:inline text-gold/35 select-none" aria-hidden="true">·</span>
              <span className="inline-flex items-baseline gap-1.5">
                <span>{T(lang, '六爻 · 易經 · 梅花 · 風水', 'LiuYao · IChing · MeiHua · FengShui')}</span>
                <strong className="font-mono text-gold font-semibold">
                  {meihuaCost}{T(lang, '點', ' pts')}
                </strong>
              </span>
              <span className="hidden sm:inline text-gold/35 select-none" aria-hidden="true">·</span>
              <span className="inline-flex items-baseline gap-1.5">
                <span>{T(lang, '大師對話', 'Master Chat')}</span>
                <strong className="font-mono text-gold font-semibold">
                  {masterCost}{T(lang, '點/輪', ' pt/turn')}
                </strong>
              </span>
            </div>
          </motion.section>
        )}

        {/* Status Messages */}
        {success && (
          <div className="mb-6 px-4 py-3.5 rounded-xl text-center bg-emerald-500/10 border border-emerald-500/30 text-emerald-700 dark:text-emerald-400 font-serif text-sm">
            {T(lang, '✦ 付款成功，機緣已存入您的帳戶。', '✦ Purchase complete. Karma has been added to your account.')}
          </div>
        )}
        {canceled && (
          <div className="mb-6 px-4 py-3.5 rounded-xl text-center bg-gold/10 border border-gold/25 text-gold font-serif text-sm">
            {T(lang, '已取消本次結帳，隨時可再次補充。', 'Checkout canceled. You can top up anytime.')}
          </div>
        )}

        {/* 3. Three Harmonious Pack Cards */}
        <section className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5 items-stretch">
          {packs.map(([packId, pack]) => {
            const hasRealDiscount = pack.originalPrice > pack.price
            const unitCost = (pack.price / 100 / pack.credits).toFixed(3)
            const badgeText = pack.popular
              ? pack.discount
                ? T(lang, `推薦 · ${pack.discount.zh}`, `Popular · ${pack.discount.en}`)
                : T(lang, '推薦', 'Popular')
              : packId === 'pack200'
                ? T(lang, '加贈 20 點', '+20 Bonus')
                : null

            return (
              <article
                key={packId}
                className={`oriental-sanctuary-card p-6 flex flex-col transition-all duration-200 hover:-translate-y-0.5 ${
                  pack.popular
                    ? 'border-gold/50'
                    : 'hover:border-gold/40'
                }`}
              >
                {/* Top Row: Credits + Restraint Inline Badge */}
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <div className="flex items-baseline gap-1.5">
                    <span className="font-serif text-[28px] font-semibold text-foreground leading-none tabular-nums">
                      {pack.credits}
                    </span>
                    <span className="font-serif text-xs text-foreground/60">
                      {T(lang, '機緣', 'Karma')}
                    </span>
                  </div>
                  {badgeText && (
                    <span
                      className={`text-[11px] font-serif font-medium px-2.5 py-0.5 rounded-full whitespace-nowrap border ${
                        pack.popular
                          ? 'border-gold/45 bg-gold/10 text-gold'
                          : 'border-emerald-500/35 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400'
                      }`}
                    >
                      {badgeText}
                    </span>
                  )}
                </div>

                <p className="text-xs font-serif text-foreground/60 mb-5">
                  {T(lang, pack.desc.zh, pack.desc.en)}
                </p>

                {/* Honest Price Block */}
                <div className="mb-5">
                  <div className="flex items-baseline gap-2">
                    <span className="font-serif text-3xl font-bold text-gold leading-none tabular-nums">
                      ${(pack.price / 100).toFixed(2)}
                    </span>
                    {hasRealDiscount && (
                      <span className="text-xs text-foreground/45 line-through tabular-nums">
                        ${(pack.originalPrice / 100).toFixed(2)}
                      </span>
                    )}
                  </div>
                  <div className="text-[11.5px] text-foreground/55 mt-1.5 tabular-nums">
                    {T(lang, `約 $${unitCost} / 點`, `~$${unitCost} / pt`)}
                  </div>
                </div>

                <div className="h-px bg-gold/15 mb-4" />

                {/* Concise, Non-Repetitive Benefits */}
                <ul className="space-y-2.5 mb-6 flex-1">
                  <li className="flex items-baseline gap-2 text-xs font-serif text-foreground/85 leading-relaxed">
                    <span className="text-gold shrink-0">·</span>
                    <span>{T(lang, '全站七派術數與玄機大師通用', 'Works across all 7 arts & Master Xuanji')}</span>
                  </li>
                  <li className="flex items-baseline gap-2 text-xs font-serif text-foreground/60 leading-relaxed">
                    <span className="text-gold/70 shrink-0">≈</span>
                    <span>
                      {T(
                        lang,
                        `${Math.floor(pack.credits / baziCost)} 次八字/紫微，或 ${Math.floor(pack.credits / meihuaCost)} 次六爻/梅花`,
                        `${Math.floor(pack.credits / baziCost)} BaZi/ZiWei or ${Math.floor(pack.credits / meihuaCost)} LiuYao/MeiHua readings`,
                      )}
                    </span>
                  </li>
                </ul>

                {/* Dual-Theme Restrained CTA */}
                <button
                  type="button"
                  onClick={() => handlePurchase(packId)}
                  disabled={loadingPack !== null}
                  className={`w-full min-h-[44px] py-2.5 px-4 rounded-xl font-serif text-sm font-semibold tracking-wider transition-all active:scale-[0.98] disabled:opacity-45 cursor-pointer ${
                    pack.popular
                      ? 'bg-[#261a0b] text-[#faf8f0] dark:bg-gold dark:text-[#191205] hover:opacity-90'
                      : 'border border-gold/40 bg-gold/10 text-gold hover:bg-[#261a0b] hover:text-[#faf8f0] hover:border-transparent dark:hover:bg-gold dark:hover:text-[#191205]'
                  }`}
                >
                  {loadingPack === packId
                    ? T(lang, '跳轉結帳中…', 'Redirecting…')
                    : T(lang, '選擇方案', 'Choose Pack')}
                </button>
              </article>
            )
          })}
        </section>

        {/* Single Quiet Footnote */}
        <p className="text-center mt-7 text-xs font-serif text-foreground/55">
          {T(lang, '機緣永久留存，無過期限制 · 安全結帳由 Stripe 提供', 'Karma never expires · Secure checkout powered by Stripe')}
        </p>
      </div>
    </div>
  )
}

export default function SubscribePage() {
  const { lang } = useLang()
  return (
    <Suspense
      fallback={
        <div className="flex-1 flex items-center justify-center py-24">
          <MysticalLoader lang={lang} />
        </div>
      }
    >
      <SubscribeContent />
    </Suspense>
  )
}
