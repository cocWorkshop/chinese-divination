'use client'

import { useState, useEffect } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { useSession } from 'next-auth/react'
import Link from 'next/link'
import { useLang } from '@/components/LanguageContext'
import MysticalLoader from '@/components/MysticalLoader'
import BackButton from '@/components/BackButton'
import ShareEarnSection from '@/components/share/ShareEarnSection'
import { catchAndReport } from '@/lib/errorReporter'
import { MasterXuanIcon } from '@/components/DivinationIcons'
import { T } from '@/lib/i18n'

const DIVINATION_ARTS = [
  { key: 'bazi', zh: '八字命理', en: 'BaZi' },
  { key: 'ziwei', zh: '紫微斗數', en: 'Zi Wei' },
  { key: 'liuyao', zh: '六爻占卜', en: 'Liu Yao' },
  { key: 'qimen', zh: '奇門遁甲', en: 'Qi Men' },
  { key: 'meihua', zh: '梅花易數', en: 'Mei Hua' },
  { key: 'fengshui', zh: '風水佈局', en: 'Feng Shui' },
  { key: 'iching', zh: '易經占卜', en: 'I Ching' },
]

export default function SharePage() {
  const { code } = useParams<{ code: string }>()
  const { data: session, status } = useSession()
  const { lang } = useLang()
  const router = useRouter()

  const [bonusCredits, setBonusCredits] = useState(3)
  const [registerBonus, setRegisterBonus] = useState(6)
  const [visibleTypes, setVisibleTypes] = useState<string[]>([])

  useEffect(() => {
    fetch('/api/share/bonus')
      .then((r) => r.json())
      .then((data) => {
        if (typeof data?.shareBonus === 'number') setBonusCredits(data.shareBonus)
        else if (typeof data?.divination === 'number') setBonusCredits(data.divination)
        if (typeof data?.registerBonus === 'number') setRegisterBonus(data.registerBonus)
      })
      .catch(catchAndReport('/api/share/bonus'))

    fetch('/api/divination/visibility')
      .then((r) => r.json())
      .then((data: { type: string; visible: boolean }[]) => {
        if (Array.isArray(data)) {
          setVisibleTypes(data.filter((d) => d.visible).map((d) => d.type))
        }
      })
      .catch(catchAndReport('/api/divination/visibility'))
  }, [])

  if (status === 'loading') {
    return (
      <div className="flex-1 flex items-center justify-center">
        <MysticalLoader lang={lang} variant="page" />
      </div>
    )
  }

  // ========== GUEST INVITE LANDING PAGE (not logged in) ==========
  if (!session) {
    const displayedArts =
      visibleTypes.length > 0
        ? DIVINATION_ARTS.filter((d) => visibleTypes.includes(d.key))
        : DIVINATION_ARTS
    const combinedReward = registerBonus + bonusCredits

    return (
      <div className="flex-1 py-6 sm:py-10 px-4 flex flex-col items-center justify-center">
        <div className="max-w-md w-full">
          <div className="mb-4">
            <BackButton fallbackHref="/" />
          </div>

          <div className="oriental-sanctuary-card overflow-hidden divide-y divide-gold/15">
            <div className="px-6 sm:px-8 pt-8 pb-6 text-center space-y-4">
              <div className="flex justify-center">
                <MasterXuanIcon size={36} />
              </div>
              <div className="space-y-1.5">
                <h1 className="text-2xl font-serif font-medium text-gold tracking-wider">
                  {T(lang, '中華占卜 · 好友邀約', 'Chinese Divination · Invitation')}
                </h1>
                <p className="text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed font-serif max-w-xs mx-auto">
                  {T(
                    lang,
                    '您的朋友邀請您體驗融合千年易學數理與當代精算的東方命理空間。',
                    'Your friend invites you to explore classical Chinese metaphysics crafted for modern clarity.',
                  )}
                </p>
              </div>

              <div className="inline-flex items-baseline gap-2 px-4 py-2.5 rounded-xl bg-gold/10 border border-gold/25">
                <span className="text-2xl font-serif font-semibold text-gold">+{combinedReward}</span>
                <span className="text-xs text-[var(--text-secondary)] font-serif">
                  {T(
                    lang,
                    `點機緣（註冊 ${registerBonus} ＋ 好友加贈 ${bonusCredits}）`,
                    `Karma (${registerBonus} welcome + ${bonusCredits} bonus)`,
                  )}
                </span>
              </div>

              <div className="flex flex-wrap justify-center gap-1.5 pt-1">
                {displayedArts.map((d) => (
                  <span
                    key={d.key}
                    className="px-2.5 py-0.5 rounded-full border border-gold/20 text-[11px] font-serif text-[var(--text-secondary)]"
                  >
                    {T(lang, d.zh, d.en)}
                  </span>
                ))}
              </div>
            </div>

            <div className="px-6 sm:px-8 py-5 flex flex-wrap justify-center gap-3">
              <Link
                href={`/register?ref=${code}`}
                className="flex-1 min-w-[160px] py-2.5 px-5 rounded-xl text-sm font-serif font-medium text-center bg-[#261a0b] text-[#faf8f0] dark:bg-gold dark:text-[#191205] hover:opacity-90 transition-opacity"
              >
                {T(lang, '接受邀約 · 免費註冊', 'Accept & Sign Up Free')}
              </Link>
              <Link
                href="/divination"
                className="py-2.5 px-4 rounded-xl text-sm font-serif text-center border border-gold/25 text-[var(--text-primary)] hover:border-gold hover:text-gold hover:bg-gold/5 transition-colors"
              >
                {T(lang, '進入占卜大廳', 'Explore')}
              </Link>
            </div>
          </div>
        </div>
      </div>
    )
  }

  // ========== LOGGED-IN FALLBACK ROUTE (reuses the exact ShareEarnSection embedded in /subscribe) ==========
  return (
    <div className="flex-1 py-6 sm:py-9 px-4 w-full max-w-2xl mx-auto">
      <div className="mb-4">
        <BackButton fallbackHref="/subscribe" />
      </div>
      <ShareEarnSection
        initialCode={code}
        onCodeChange={(nextCode) => router.push(`/share/${nextCode}`)}
        headingAs="h1"
      />
    </div>
  )
}
