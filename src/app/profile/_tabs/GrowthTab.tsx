'use client'

import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { useLang } from '@/components/LanguageContext'
import { T, langKey as toLangKey } from '@/lib/i18n'
import MysticalLoader from '@/components/MysticalLoader'
import type { UserGrowthProfile, RealmTierInfo, Achievement } from '@/lib/growth/types'
import { MasterXuanIcon, CheckSealIcon } from '@/components/DivinationIcons'

export default function GrowthTab() {
  const { lang } = useLang()
  const [profile, setProfile] = useState<UserGrowthProfile | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [selectedRealm, setSelectedRealm] = useState<RealmTierInfo | null>(null)

  useEffect(() => {
    fetch('/api/user/growth')
      .then(res => {
        if (!res.ok) throw new Error('Failed to fetch growth profile')
        return res.json()
      })
      .then((data: UserGrowthProfile) => {
        setProfile(data)
        setSelectedRealm(data.currentRealm)
        setLoading(false)
      })
      .catch(err => {
        console.error(err)
        setError(err.message || 'Error loading growth data')
        setLoading(false)
      })
  }, [])

  if (loading) {
    return (
      <div className="py-10 flex items-center justify-center">
        <MysticalLoader
          lang={lang}
          variant="page"
          size="sm"
          message={T(lang, '載入修為檔案中...', 'Loading cultivation profile...')}
        />
      </div>
    )
  }

  if (error || !profile) {
    return (
      <div className="oriental-sanctuary-card p-6 text-center text-foreground/65 text-sm font-serif">
        {T(lang, '修為數據載入失敗，請稍後重試。', 'Failed to load cultivation data. Please try again.')}
      </div>
    )
  }

  const current = profile.currentRealm
  const langKey = toLangKey(lang)
  const activeRealmInfo = selectedRealm || current

  return (
    <div className="space-y-5">
      {/* Unified Cultivation Card: Current Realm + Credit Grant Breakdown + Nine Realms */}
      <div className="oriental-sanctuary-card divide-y divide-gold/15">
        {/* 1. Compact Horizontal Current Realm Header & Progress */}
        <section className="p-5 sm:p-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="w-12 h-12 rounded-full border border-gold/35 bg-gold/10 flex items-center justify-center text-2xl font-serif text-gold shrink-0">
                {current.badge}
              </div>
              <div className="min-w-0">
                <h2 className="text-lg sm:text-xl font-serif text-gold font-medium tracking-wide">
                  {current.title[langKey]}
                </h2>
                <p className="text-xs text-foreground/65 mt-0.5 leading-relaxed">
                  {current.description[langKey]}
                </p>
              </div>
            </div>

            <div className="sm:text-right shrink-0">
              <div className="text-xl font-mono font-semibold text-gold tabular-nums">
                {profile.xp} <span className="text-xs font-sans font-normal text-foreground/55">XP</span>
              </div>
              <div className="text-[11px] text-foreground/55 mt-0.5 tabular-nums">
                {profile.nextRealm
                  ? `${T(lang, '距下一階還需', 'Next tier in')} ${profile.xpToNextLevel} XP`
                  : T(lang, '已達極致境界', 'Pinnacle Reached')}
              </div>
            </div>
          </div>

          <div className="mt-4">
            <div className="w-full h-1.5 rounded-full bg-foreground/10 overflow-hidden">
              <div
                className="h-full rounded-full bg-gold transition-all duration-700 ease-out"
                style={{ width: `${profile.levelProgressPercent}%` }}
              />
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-foreground/55 mt-2">
              <span className="font-serif">
                {T(
                  lang,
                  `累計入帳 ${profile.creditsGranted} 點機緣 · 每 ${profile.creditsPerXp} 點 = 1 XP`,
                  `${profile.creditsGranted} Karma granted · ${profile.creditsPerXp} pts = 1 XP`
                )}
              </span>
              <span className="font-mono tabular-nums">
                {current.minXp} → {profile.nextRealm ? `${profile.nextRealm.minXp} XP` : '∞'}
              </span>
            </div>
          </div>
        </section>

        {/* 2. Credit Grant Sources Strip (3 hairline-divided columns) */}
        <section className="grid grid-cols-3 divide-x divide-gold/15 text-center">
          <div className="py-3.5 px-2">
            <div className="text-[11px] font-serif text-foreground/60">{T(lang, '結緣充值', 'Recharges')}</div>
            <div className="text-sm sm:text-base font-mono font-semibold text-gold tabular-nums mt-0.5">
              {profile.creditBreakdown.purchase} <span className="text-[11px] font-serif font-normal text-foreground/50">{T(lang, '點', 'pts')}</span>
            </div>
          </div>
          <div className="py-3.5 px-2">
            <div className="text-[11px] font-serif text-foreground/60">{T(lang, '分享與禮遇', 'Shares & Daily')}</div>
            <div className="text-sm sm:text-base font-mono font-semibold text-gold tabular-nums mt-0.5">
              {profile.creditBreakdown.rewards} <span className="text-[11px] font-serif font-normal text-foreground/50">{T(lang, '點', 'pts')}</span>
            </div>
          </div>
          <div className="py-3.5 px-2">
            <div className="text-[11px] font-serif text-foreground/60">{T(lang, '補償與贈予', 'Grants')}</div>
            <div className="text-sm sm:text-base font-mono font-semibold text-gold tabular-nums mt-0.5">
              {profile.creditBreakdown.other} <span className="text-[11px] font-serif font-normal text-foreground/50">{T(lang, '點', 'pts')}</span>
            </div>
          </div>
        </section>

        {/* 3. Master Reflection Line */}
        <section className="px-5 sm:px-6 py-4 flex items-start gap-3">
          <MasterXuanIcon size={20} className="shrink-0 mt-0.5" />
          <p className="text-xs sm:text-sm font-serif text-foreground/80 leading-relaxed italic">
            「{profile.masterGreeting[langKey]}」
          </p>
        </section>

        {/* 4. Nine Realms Stepper */}
        <section className="p-5 sm:p-6">
          <div className="flex items-center justify-between mb-3.5">
            <h3 className="text-xs font-serif tracking-widest text-gold uppercase">
              {T(lang, '易道九階', 'Nine Realms')}
            </h3>
            <span className="text-[11px] text-foreground/50 font-serif">
              {T(lang, '點選查看各階詳解', 'Select a tier')}
            </span>
          </div>

          <div className="grid grid-cols-3 sm:grid-cols-9 gap-1.5">
            {profile.realms.map((realm) => {
              const isCurrent = realm.tier === profile.tier
              const isUnlocked = profile.xp >= realm.minXp
              const isSelected = activeRealmInfo.tier === realm.tier

              return (
                <button
                  key={realm.tier}
                  type="button"
                  onClick={() => setSelectedRealm(realm)}
                  className={`relative flex flex-col items-center justify-center py-2.5 px-1 rounded-xl border transition-colors cursor-pointer ${
                    isSelected
                      ? 'border-gold bg-gold/15 text-gold'
                      : isCurrent
                      ? 'border-gold/50 bg-gold/10 text-gold'
                      : isUnlocked
                      ? 'border-gold/15 bg-background/40 text-foreground/80 hover:border-gold/40'
                      : 'border-gold/10 bg-background/20 text-foreground/45 hover:text-foreground/70'
                  }`}
                >
                  {isCurrent && (
                    <span className="absolute -top-1.5 px-1.5 py-0.5 text-[9px] bg-[#261a0b] text-[#faf8f0] dark:bg-gold dark:text-[#191205] rounded-full font-bold leading-none">
                      NOW
                    </span>
                  )}
                  <span className="text-base font-serif">{realm.badge}</span>
                  <span className="text-[10px] font-mono tabular-nums mt-0.5 opacity-75">
                    {realm.minXp}
                  </span>
                </button>
              )
            })}
          </div>

          {activeRealmInfo && (
            <motion.div
              key={activeRealmInfo.tier}
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              className="mt-4 pt-3.5 border-t border-gold/15 text-xs space-y-1"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-serif font-medium text-gold">
                  {activeRealmInfo.title[langKey]}
                </span>
                <span className="text-foreground/55 font-mono tabular-nums text-[11px]">
                  {activeRealmInfo.minXp} XP
                </span>
              </div>
              <p className="text-foreground/75 leading-relaxed">
                {activeRealmInfo.description[langKey]}
              </p>
              <p className="text-gold/75 italic font-serif text-[11px]">
                {activeRealmInfo.quote[langKey]}
              </p>
            </motion.div>
          )}
        </section>
      </div>

      {/* 5. Achievements & Seals (Usage Milestones) */}
      <div className="oriental-sanctuary-card p-5 sm:p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-xs font-serif tracking-widest text-gold uppercase">
            {T(lang, '術數修為印記', 'Achievements & Seals')}
          </h3>
          <span className="text-xs text-foreground/55 font-mono tabular-nums">
            {profile.achievements.filter(a => a.unlocked).length} / {profile.achievements.length}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {profile.achievements.map((item: Achievement) => (
            <div
              key={item.id}
              className={`p-3.5 rounded-xl border flex items-start gap-3 transition-colors ${
                item.unlocked
                  ? 'border-gold/30 bg-gold/5'
                  : 'border-gold/10 bg-background/30 opacity-65'
              }`}
            >
              <div
                className={`w-9 h-9 rounded-full flex items-center justify-center text-base font-serif shrink-0 border ${
                  item.unlocked
                    ? 'bg-gold/15 text-gold border-gold/35'
                    : 'bg-foreground/5 text-foreground/40 border-gold/10'
                }`}
              >
                {item.icon}
              </div>

              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <h4 className="font-serif text-sm font-medium text-foreground truncate">
                    {item.name[langKey]}
                  </h4>
                  {item.unlocked ? (
                    <span className="text-[10px] text-gold inline-flex items-center gap-1 font-serif shrink-0">
                      <CheckSealIcon size={12} color="currentColor" />
                      <span>{T(lang, '已得', 'Unlocked')}</span>
                    </span>
                  ) : (
                    <span className="text-[10px] text-foreground/50 font-mono tabular-nums shrink-0">
                      {item.currentVal} / {item.targetVal}
                    </span>
                  )}
                </div>

                <p className="text-xs text-foreground/60 mt-1 leading-snug">
                  {item.description[langKey]}
                </p>

                {!item.unlocked && (
                  <div className="w-full bg-foreground/10 rounded-full h-1 mt-2 overflow-hidden">
                    <div
                      className="bg-gold/60 h-full rounded-full transition-all duration-500"
                      style={{ width: `${item.progress}%` }}
                    />
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
