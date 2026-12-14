/**
 * User Growth System & Chinese Divination Mastery Levels
 * Types & Domain Interfaces
 */

export interface CreditGrantBreakdown {
  /** Paid recharges (grant_purchase) */
  purchase: number
  /** Share, daily check-in, gift & referral rewards (grant_share, grant_daily, grant_gift, etc.) */
  rewards: number
  /** Compensation, admin grants & other credit grants */
  other: number
}

export interface GrowthStats {
  usageDivination: number
  usageMaster: number
  usageChat: number
  /** Cumulative positive Karma credits granted across all sources (10 credits = 1 XP). */
  totalCreditsGranted?: number
  /** Optional breakdown of granted credits by source category. */
  creditBreakdown?: CreditGrantBreakdown
  typeCounts?: Record<string, number>
  completedReadingsCount?: number
  memberSince?: Date | string | null
}

export interface LocalizedText {
  zh: string
  'zh-TW': string
  en: string
}

export interface RealmTierInfo {
  tier: number
  name: LocalizedText
  title: LocalizedText
  badge: string
  color: string
  minXp: number
  maxXp: number | null
  description: LocalizedText
  quote: LocalizedText
}

export interface Achievement {
  id: string
  icon: string
  name: LocalizedText
  description: LocalizedText
  unlocked: boolean
  progress: number // 0 - 100
  currentVal: number
  targetVal: number
}

export interface XpBreakdownItem {
  count: number
  weight: number
  xp: number
}

export interface UserGrowthProfile {
  xp: number
  tier: number
  currentRealm: RealmTierInfo
  nextRealm: RealmTierInfo | null
  xpToNextLevel: number
  levelProgressPercent: number
  /** Total cumulative Karma credits granted across all sources. */
  creditsGranted: number
  /** Conversion ratio: how many granted credits yield 1 cultivation XP (10). */
  creditsPerXp: number
  /** Remaining granted credits needed to earn the next +1 XP (1..10). */
  creditsToNextXp: number
  /** Categorized breakdown of granted Karma credits. */
  creditBreakdown: CreditGrantBreakdown
  /** Usage counts (retained for Achievements & backward compatibility; no longer yields XP). */
  breakdown: {
    divination: XpBreakdownItem
    master: XpBreakdownItem
    chat: XpBreakdownItem
  }
  realms: RealmTierInfo[]
  achievements: Achievement[]
  masterGreeting: LocalizedText
}
