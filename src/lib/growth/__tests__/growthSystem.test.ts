import { describe, it, expect } from 'vitest'
import {
  calculateGrowth,
  checkAchievements,
  summarizeCreditGrantRows,
  REALM_TIERS,
  CREDITS_PER_XP,
  XP_WEIGHT_DIVINATION,
  XP_WEIGHT_MASTER,
  XP_WEIGHT_CHAT,
} from '../growthSystem'

describe('growthSystem - calculateGrowth (10 granted credits = 1 XP)', () => {
  it('returns initial tier 1 for new user with zero granted credits', () => {
    const profile = calculateGrowth({
      usageDivination: 0,
      usageMaster: 0,
      usageChat: 0,
      totalCreditsGranted: 0,
    })

    expect(CREDITS_PER_XP).toBe(10)
    expect(XP_WEIGHT_DIVINATION).toBe(0)
    expect(XP_WEIGHT_MASTER).toBe(0)
    expect(XP_WEIGHT_CHAT).toBe(0)
    expect(profile.xp).toBe(0)
    expect(profile.tier).toBe(1)
    expect(profile.creditsGranted).toBe(0)
    expect(profile.creditsPerXp).toBe(10)
    expect(profile.creditsToNextXp).toBe(10)
    expect(profile.currentRealm.title['zh-TW']).toContain('一階 · 初探玄門')
    expect(profile.nextRealm?.tier).toBe(2)
    expect(profile.xpToNextLevel).toBe(50)
    expect(profile.levelProgressPercent).toBe(0)
    expect(profile.breakdown.divination.xp).toBe(0)
    expect(profile.breakdown.master.xp).toBe(0)
    expect(profile.breakdown.chat.xp).toBe(0)
  })

  it('derives XP strictly from granted credits (10 credits = 1 XP) and ignores usage counts for XP', () => {
    // High usage counts with 0 granted credits yields 0 XP (usage still feeds Achievements)
    const usageOnly = calculateGrowth({
      usageDivination: 50,
      usageMaster: 30,
      usageChat: 20,
      totalCreditsGranted: 0,
    })
    expect(usageOnly.xp).toBe(0)
    expect(usageOnly.tier).toBe(1)
    expect(usageOnly.breakdown.divination.count).toBe(50)
    expect(usageOnly.achievements.find(a => a.id === 'first_divination')?.unlocked).toBe(true)

    // 1,257 granted credits -> floor(1257 / 10) = 125 XP (Tier 3: 100..200)
    const profile = calculateGrowth({
      usageDivination: 4,
      usageMaster: 5,
      usageChat: 3,
      totalCreditsGranted: 1257,
      creditBreakdown: { purchase: 1000, rewards: 207, other: 50 },
    })

    expect(profile.xp).toBe(125)
    expect(profile.creditsGranted).toBe(1257)
    expect(profile.creditsToNextXp).toBe(3)
    expect(profile.creditBreakdown).toEqual({ purchase: 1000, rewards: 207, other: 50 })
    expect(profile.tier).toBe(3)
    expect(profile.currentRealm.title.zh).toContain('三阶 · 洞察阴阳')
    expect(profile.currentRealm.title.en).toBe('Tier III: Yin-Yang Adept')
    expect(profile.nextRealm?.tier).toBe(4)
    expect(profile.xpToNextLevel).toBe(75) // 200 - 125 = 75
    expect(profile.levelProgressPercent).toBe(25)
  })

  it('correctly transitions across all 9 geometric tier boundaries (0, 50, 100, 200, 400, 800, 1600, 3200, 6400 XP)', () => {
    const atCredits = (c: number) =>
      calculateGrowth({ usageDivination: 0, usageMaster: 0, usageChat: 0, totalCreditsGranted: c })

    // Tier 1: 0 - 49 XP (499 credits = 49 XP)
    expect(atCredits(499).xp).toBe(49)
    expect(atCredits(499).tier).toBe(1)

    // Tier 2: 50 - 99 XP (500 credits = 50 XP)
    const t2 = atCredits(500)
    expect(t2.xp).toBe(50)
    expect(t2.tier).toBe(2)
    expect(t2.levelProgressPercent).toBe(0)

    // Tier 3: 100 - 199 XP (1000 credits = 100 XP)
    expect(atCredits(1000).xp).toBe(100)
    expect(atCredits(1000).tier).toBe(3)

    // Tier 4: 200 - 399 XP (2000 credits = 200 XP)
    expect(atCredits(2000).xp).toBe(200)
    expect(atCredits(2000).tier).toBe(4)

    // Tier 5: 400 - 799 XP (4000 credits = 400 XP)
    expect(atCredits(4000).xp).toBe(400)
    expect(atCredits(4000).tier).toBe(5)

    // Tier 6: 800 - 1599 XP (8000 credits = 800 XP)
    expect(atCredits(8000).xp).toBe(800)
    expect(atCredits(8000).tier).toBe(6)

    // Tier 7: 1600 - 3199 XP (16000 credits = 1600 XP)
    expect(atCredits(16000).xp).toBe(1600)
    expect(atCredits(16000).tier).toBe(7)

    // Tier 8: 3200 - 6399 XP (32000 credits = 3200 XP)
    expect(atCredits(32000).xp).toBe(3200)
    expect(atCredits(32000).tier).toBe(8)

    // Tier 9: >= 6400 XP (64000 credits = 6400 XP)
    const t9 = atCredits(64000)
    expect(t9.xp).toBe(6400)
    expect(t9.tier).toBe(9)
    expect(t9.nextRealm).toBeNull()
    expect(t9.xpToNextLevel).toBe(0)
    expect(t9.levelProgressPercent).toBe(100)

    // Beyond max level stays tier 9
    const t9Plus = atCredits(100000)
    expect(t9Plus.tier).toBe(9)
    expect(t9Plus.nextRealm).toBeNull()
    expect(t9Plus.levelProgressPercent).toBe(100)
  })

  it('handles negative or NaN values gracefully', () => {
    const profile = calculateGrowth({
      usageDivination: -5,
      usageMaster: -2,
      usageChat: -10,
      totalCreditsGranted: -100,
    })
    expect(profile.xp).toBe(0)
    expect(profile.creditsGranted).toBe(0)
    expect(profile.tier).toBe(1)

    const nanProfile = calculateGrowth({
      usageDivination: 0,
      usageMaster: 0,
      usageChat: 0,
      totalCreditsGranted: Number.NaN,
    })
    expect(nanProfile.xp).toBe(0)
    expect(nanProfile.tier).toBe(1)
  })
})

describe('growthSystem - summarizeCreditGrantRows', () => {
  it('sums all positive grant* categories while ignoring deduct and refund actions', () => {
    const summary = summarizeCreditGrantRows([
      { action: 'grant_purchase', _sum: { amount: 220 } },
      { action: 'grant_daily', _sum: { amount: 15 } },
      { action: 'grant_share', _sum: { amount: 30 } },
      { action: 'grant_gift', _sum: { amount: 20 } },
      { action: 'grant_compensation', _sum: { amount: 10 } },
      { action: 'grant_admin', _sum: { amount: 50 } },
      { action: 'deduct', _sum: { amount: -100 } },
      { action: 'refund', _sum: { amount: 5 } },
    ])

    expect(summary.creditBreakdown).toEqual({
      purchase: 220,
      rewards: 65,
      other: 60,
    })
    expect(summary.totalCreditsGranted).toBe(345)
  })
})

describe('growthSystem - checkAchievements', () => {
  it('unlocks achievements progressively based on milestones', () => {
    // Clean user: no achievements unlocked
    const a0 = checkAchievements({ usageDivination: 0, usageMaster: 0, usageChat: 0 }, 1)
    expect(a0.find(a => a.id === 'first_divination')?.unlocked).toBe(false)
    expect(a0.find(a => a.id === 'master_confidant')?.unlocked).toBe(false)
    expect(a0.find(a => a.id === 'diverse_scholar')?.unlocked).toBe(false)
    expect(a0.find(a => a.id === 'hundred_readings')?.unlocked).toBe(false)

    // User with 1 divination: first_divination unlocked
    const a1 = checkAchievements({ usageDivination: 1, usageMaster: 0, usageChat: 0 }, 1)
    expect(a1.find(a => a.id === 'first_divination')?.unlocked).toBe(true)
    expect(a1.find(a => a.id === 'first_divination')?.progress).toBe(100)

    // User with 12 master chats and 3 types
    const a2 = checkAchievements({
      usageDivination: 5,
      usageMaster: 12,
      usageChat: 10,
      typeCounts: { bazi: 2, ziwei: 2, liuyao: 1 },
    }, 3)

    expect(a2.find(a => a.id === 'first_divination')?.unlocked).toBe(true)
    expect(a2.find(a => a.id === 'master_confidant')?.unlocked).toBe(true)
    expect(a2.find(a => a.id === 'diverse_scholar')?.unlocked).toBe(true)
    expect(a2.find(a => a.id === 'deep_contemplation')?.unlocked).toBe(true)
    expect(a2.find(a => a.id === 'hundred_readings')?.unlocked).toBe(false)
    expect(a2.find(a => a.id === 'hundred_readings')?.currentVal).toBe(5)
    expect(a2.find(a => a.id === 'adept_master')?.unlocked).toBe(false)

    // Seasoned master at tier 5 with 105 divinations
    const a3 = checkAchievements({
      usageDivination: 105,
      usageMaster: 50,
      usageChat: 20,
    }, 5)
    expect(a3.find(a => a.id === 'hundred_readings')?.unlocked).toBe(true)
    expect(a3.find(a => a.id === 'adept_master')?.unlocked).toBe(true)
  })
})

describe('growthSystem - Realm metadata integrity', () => {
  it('has 9 valid realm tiers with unique tier numbers and non-empty translations', () => {
    expect(REALM_TIERS).toHaveLength(9)

    REALM_TIERS.forEach((realm, idx) => {
      expect(realm.tier).toBe(idx + 1)
      expect(realm.name.zh).toBeTruthy()
      expect(realm.name['zh-TW']).toBeTruthy()
      expect(realm.name.en).toBeTruthy()
      expect(realm.title.zh).toBeTruthy()
      expect(realm.title['zh-TW']).toBeTruthy()
      expect(realm.title.en).toBeTruthy()
      expect(realm.badge).toBeTruthy()
      expect(realm.color).toMatch(/^#[0-9a-fA-F]{6}$/)
      expect(realm.description.zh).toBeTruthy()
      expect(realm.quote.zh).toBeTruthy()

      if (idx > 0) {
        expect(realm.minXp).toBe(REALM_TIERS[idx - 1].maxXp)
      }
    })
  })
})
