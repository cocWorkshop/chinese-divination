import { SolarDay, HeavenStem } from 'tyme4ts'
import { Lunar } from 'lunar-typescript'
import { calculateBazi, evaluateLiuNianLuck } from './baziCalculator'

export type PersonalDailyMood = 'lucky' | 'neutral' | 'cautious'
export type PersonalBranchRelation = 'clash' | 'combine' | 'fuyin' | null

export interface PersonalBirthProfileInput {
  birthDate?: string | null
  birthTime?: string | null
  exactTime?: string | null
  birthPlace?: string | null
  gender?: string | null
  timeMode?: string | null
  calendarType?: string | null
  birthLng?: number | null
  birthLat?: number | null
}

export interface PersonalDailyAlmanac {
  /** Natal Day Master stem + element (e.g. '戊土') */
  dayMaster: string
  /** Today's SixtyCycle pillar (e.g. '庚申') */
  todayGanZhi: string
  /** Ten God of today's Heaven Stem relative to Day Master (Traditional Chinese) */
  tenGod: string
  tenGodEn: string
  /** Overall daily alignment */
  mood: PersonalDailyMood
  moodLabelZh: string
  moodLabelEn: string
  /** Natal Day Branch vs today's Earth Branch relationship */
  relation: PersonalBranchRelation
  relationLabelZh: string | null
  relationLabelEn: string | null
  /** 2–3 grounded personal auspicious actions (喜) */
  xiZh: string[]
  xiEn: string[]
  /** 2–3 grounded personal avoidance reminders (忌) */
  jiZh: string[]
  jiEn: string[]
}

const TEN_GOD_TRAD: Record<string, { zh: string; en: string }> = {
  比肩: { zh: '比肩', en: 'Companion' },
  劫财: { zh: '劫財', en: 'Rob Wealth' },
  劫財: { zh: '劫財', en: 'Rob Wealth' },
  食神: { zh: '食神', en: 'Eating God' },
  伤官: { zh: '傷官', en: 'Hurting Officer' },
  傷官: { zh: '傷官', en: 'Hurting Officer' },
  偏财: { zh: '偏財', en: 'Indirect Wealth' },
  偏財: { zh: '偏財', en: 'Indirect Wealth' },
  正财: { zh: '正財', en: 'Direct Wealth' },
  正財: { zh: '正財', en: 'Direct Wealth' },
  七杀: { zh: '七殺', en: 'Seven Killings' },
  七殺: { zh: '七殺', en: 'Seven Killings' },
  正官: { zh: '正官', en: 'Direct Officer' },
  偏印: { zh: '偏印', en: 'Indirect Seal' },
  正印: { zh: '正印', en: 'Direct Seal' },
}

const BRANCH_CLASH: Record<string, string> = {
  子: '午', 午: '子',
  丑: '未', 未: '丑',
  寅: '申', 申: '寅',
  卯: '酉', 酉: '卯',
  辰: '戌', 戌: '辰',
  巳: '亥', 亥: '巳',
}

const BRANCH_COMBINE: Record<string, string> = {
  子: '丑', 丑: '子',
  寅: '亥', 亥: '寅',
  卯: '戌', 戌: '卯',
  辰: '酉', 酉: '辰',
  巳: '申', 申: '巳',
  午: '未', 未: '午',
}

interface GuidanceSet {
  xiZh: string[]
  xiEn: string[]
  jiZh: string[]
  jiEn: string[]
}

/**
 * Grounded, everyday guidance mapped from Ten God × Daily Mood (favorable vs cautious).
 */
const TEN_GOD_GUIDANCE: Record<string, { favorable: GuidanceSet; cautious: GuidanceSet }> = {
  比肩: {
    favorable: {
      xiZh: ['同行協作', '推進本業', '拜訪朋友'],
      xiEn: ['Teamwork', 'Core Work', 'Catch Up'],
      jiZh: ['單打獨鬥', '拖延決斷'],
      jiEn: ['Going Solo', 'Delaying'],
    },
    cautious: {
      xiZh: ['獨立專注', '守住節奏'],
      xiEn: ['Solo Focus', 'Steady Pace'],
      jiZh: ['盲目攀比', '意氣爭執', '輕易借貸'],
      jiEn: ['Comparing', 'Ego Clashes', 'Lending'],
    },
  },
  劫財: {
    favorable: {
      xiZh: ['拓展人脈', '資源整合', '主動爭取'],
      xiEn: ['Networking', 'Pooling Resources', 'Pitching'],
      jiZh: ['過度客氣', '錯失節奏'],
      jiEn: ['Over-hesitation', 'Missing Timing'],
    },
    cautious: {
      xiZh: ['看緊預算', '低調收斂'],
      xiEn: ['Guard Budget', 'Stay Low-key'],
      jiZh: ['衝動消費', '合夥拍板', '高風險投資'],
      jiEn: ['Impulse Spend', 'Risky Deals', 'Speculation'],
    },
  },
  食神: {
    favorable: {
      xiZh: ['表達提案', '創意輸出', '輕鬆聚會'],
      xiEn: ['Pitch Ideas', 'Creative Work', 'Gatherings'],
      jiZh: ['過度安逸', '分心多線'],
      jiEn: ['Over-relaxing', 'Multitasking'],
    },
    cautious: {
      xiZh: ['節制飲食', '精簡待辦'],
      xiEn: ['Light Routine', 'Trim Tasks'],
      jiZh: ['過度消耗', '承諾過滿'],
      jiEn: ['Overexertion', 'Overpromising'],
    },
  },
  傷官: {
    favorable: {
      xiZh: ['打破僵局', '展示才華', '技術攻關'],
      xiEn: ['Break Deadlocks', 'Showcase Skills', 'Problem Solving'],
      jiZh: ['言辭過銳', '忽略細節'],
      jiEn: ['Sharp Words', 'Skipping Details'],
    },
    cautious: {
      xiZh: ['管住情緒', '先聽後說'],
      xiEn: ['Stay Calm', 'Listen First'],
      jiZh: ['正面頂撞', '口舌是非', '衝動辭職'],
      jiEn: ['Confrontation', 'Gossip', 'Rash Quitting'],
    },
  },
  偏財: {
    favorable: {
      xiZh: ['商務洽談', '把握機會', '副業推進'],
      xiEn: ['Negotiations', 'Seize Openings', 'Side Projects'],
      jiZh: ['見好不收', '鋪張浪費'],
      jiEn: ['Overreaching', 'Overspending'],
    },
    cautious: {
      xiZh: ['核對帳目', '穩健理財'],
      xiEn: ['Audit Finances', 'Play Safe'],
      jiZh: ['追高投機', '大額支出', '輕信內幕'],
      jiEn: ['Chasing Gains', 'Big Purchases', 'Hot Tips'],
    },
  },
  正財: {
    favorable: {
      xiZh: ['簽約落實', '收款結算', '務實規劃'],
      xiEn: ['Close Deals', 'Settle Bills', 'Practical Plans'],
      jiZh: ['好高騖遠', '臨時變卦'],
      jiEn: ['Overambition', 'Last-minute Swaps'],
    },
    cautious: {
      xiZh: ['量入為出', '專注主業'],
      xiEn: ['Live Within Means', 'Core Duties'],
      jiZh: ['貪小失大', '帳目疏漏'],
      jiEn: ['Penny-wise', 'Billing Slips'],
    },
  },
  七殺: {
    favorable: {
      xiZh: ['攻堅難題', '果斷決策', '爭取突破'],
      xiEn: ['Tackle Hard Tasks', 'Decisive Action', 'Breakthroughs'],
      jiZh: ['猶豫不決', '過度緊繃'],
      jiEn: ['Indecision', 'Over-tension'],
    },
    cautious: {
      xiZh: ['低調復盤', '以柔克剛'],
      xiEn: ['Quiet Review', 'Gentle Approach'],
      jiZh: ['硬碰硬', '重大冒險', '情緒上頭'],
      jiEn: ['Head-on Clashes', 'Big Risks', 'Hot Temper'],
    },
  },
  正官: {
    favorable: {
      xiZh: ['對接上司', '處理公事', '確立規則'],
      xiEn: ['Align With Leads', 'Formal Matters', 'Set Standards'],
      jiZh: ['散漫遲到', '越界行事'],
      jiEn: ['Tardiness', 'Overstepping'],
    },
    cautious: {
      xiZh: ['按規矩辦', '留好紀錄'],
      xiEn: ['Follow Protocol', 'Keep Records'],
      jiZh: ['草率簽字', '頂撞權威'],
      jiEn: ['Hasty Signing', 'Clashing Upward'],
    },
  },
  偏印: {
    favorable: {
      xiZh: ['深度思考', '獨處充電', '跨界靈感'],
      xiEn: ['Deep Thinking', 'Recharge Solo', 'Fresh Angles'],
      jiZh: ['鑽牛角尖', '過度疏離'],
      jiEn: ['Overthinking', 'Isolating'],
    },
    cautious: {
      xiZh: ['調整作息', '回歸簡單'],
      xiEn: ['Rest Well', 'Keep It Simple'],
      jiZh: ['胡思亂想', '反覆猶疑', '輕易推翻'],
      jiEn: ['Spiraling', 'Second-guessing', 'Scrapping Plans'],
    },
  },
  正印: {
    favorable: {
      xiZh: ['學習進修', '請教貴人', '簽署文書'],
      xiEn: ['Study & Learn', 'Seek Mentors', 'Paperwork'],
      jiZh: ['過度依賴', '光想不做'],
      jiEn: ['Over-relying', 'All Talk'],
    },
    cautious: {
      xiZh: ['精簡資訊', '穩步落實'],
      xiEn: ['Cut Noise', 'Steady Execution'],
      jiZh: ['固步自封', '拖延行動'],
      jiEn: ['Stubbornness', 'Procrastination'],
    },
  },
}

function resolveSolarBirthDate(rawBirthDate: string, calendarType?: string | null): string | null {
  const trimmed = rawBirthDate.trim()
  if (!/^\d{4}-\d{1,2}-\d{1,2}$/.test(trimmed)) return null
  const [y, m, d] = trimmed.split('-').map(Number)
  if (![y, m, d].every(Number.isFinite) || y < 1900 || y > 2100) return null

  if (calendarType === 'lunar') {
    try {
      const solar = Lunar.fromYmd(y, m, d).getSolar()
      return `${solar.getYear()}-${String(solar.getMonth()).padStart(2, '0')}-${String(solar.getDay()).padStart(2, '0')}`
    } catch {
      return null
    }
  }
  return `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`
}

/**
 * Computes a logged-in user's authentic Ziping daily alignment (個人流日喜忌)
 * by comparing today's SixtyCycle pillar against their natal BaZi Day Master,
 * Favorable/Avoid elements, and natal Day Branch.
 */
export function calculatePersonalDailyAlmanac(
  profile: PersonalBirthProfileInput,
  dateInput?: Date,
): PersonalDailyAlmanac | null {
  if (!profile.birthDate) return null
  const solarBirthDate = resolveSolarBirthDate(profile.birthDate, profile.calendarType)
  if (!solarBirthDate) return null

  let chart
  try {
    const isPrecise = profile.timeMode === 'precise' && Boolean(profile.exactTime)
    chart = calculateBazi(
      solarBirthDate,
      isPrecise ? '' : (profile.birthTime || ''),
      profile.birthPlace || '',
      profile.gender === 'female' ? 'female' : 'male',
      isPrecise ? (profile.exactTime || undefined) : undefined,
      profile.birthLng ?? null,
      profile.birthLat ?? null,
      { liuNianCount: 1 },
    )
  } catch {
    return null
  }

  const now = dateInput || new Date()
  const solarDay = SolarDay.fromYmd(now.getFullYear(), now.getMonth() + 1, now.getDate())
  const sixtyCycleDay = solarDay.getSixtyCycleDay()
  const todayCycle = sixtyCycleDay.getSixtyCycle()
  const todayStem = todayCycle.getHeavenStem().getName()
  const todayBranch = todayCycle.getEarthBranch().getName()
  const todayGanZhi = todayCycle.getName()

  // Exact Ten God relative to natal Day Master
  const rawTenGod = HeavenStem.fromName(chart.dayMaster.stem)
    .getTenStar(todayCycle.getHeavenStem())
    .getName()
  const tenGodEntry = TEN_GOD_TRAD[rawTenGod] ?? { zh: rawTenGod, en: rawTenGod }

  // Natal Day Branch interaction
  const natalDayBranch = chart.dayPillar.branch
  let relation: PersonalBranchRelation = null
  let relationLabelZh: string | null = null
  let relationLabelEn: string | null = null
  if (BRANCH_CLASH[todayBranch] === natalDayBranch) {
    relation = 'clash'
    relationLabelZh = '日支逢沖'
    relationLabelEn = 'Day Clash'
  } else if (BRANCH_COMBINE[todayBranch] === natalDayBranch) {
    relation = 'combine'
    relationLabelZh = '日支六合'
    relationLabelEn = 'Day Harmony'
  } else if (todayBranch === natalDayBranch) {
    relation = 'fuyin'
    relationLabelZh = '日支伏吟'
    relationLabelEn = 'Day Echo'
  }

  // Authentic Ziping luck evaluation (stem 40% + branch 60% + Day Branch clash/combine)
  const isLucky = evaluateLiuNianLuck(
    todayStem,
    todayBranch,
    chart.luckyElements,
    chart.avoidElements,
    undefined,
    natalDayBranch,
  )

  const mood: PersonalDailyMood =
    isLucky === true ? 'lucky' : isLucky === false ? 'cautious' : 'neutral'

  const moodLabels: Record<PersonalDailyMood, { zh: string; en: string }> = {
    lucky: { zh: '喜用', en: 'Favorable' },
    neutral: { zh: '平和', en: 'Balanced' },
    cautious: { zh: '宜慎', en: 'Cautious' },
  }

  const bucket = TEN_GOD_GUIDANCE[tenGodEntry.zh] ?? TEN_GOD_GUIDANCE['正印']
  const base = mood === 'cautious' ? bucket.cautious : bucket.favorable

  const xiZh = [...base.xiZh]
  const xiEn = [...base.xiEn]
  const jiZh = [...base.jiZh]
  const jiEn = [...base.jiEn]

  // Reflect concrete Day Branch clash / combine in guidance without bloating length
  if (relation === 'clash') {
    if (!jiZh.includes('重大決定')) {
      jiZh.unshift('重大決定')
      jiEn.unshift('Major Decisions')
    }
  } else if (relation === 'combine' && mood !== 'cautious') {
    if (!xiZh.includes('約見合作')) {
      xiZh.unshift('約見合作')
      xiEn.unshift('Key Meetings')
    }
  }

  return {
    dayMaster: `${chart.dayMaster.stem}${chart.dayMaster.element}`,
    todayGanZhi,
    tenGod: tenGodEntry.zh,
    tenGodEn: tenGodEntry.en,
    mood,
    moodLabelZh: moodLabels[mood].zh,
    moodLabelEn: moodLabels[mood].en,
    relation,
    relationLabelZh,
    relationLabelEn,
    xiZh: xiZh.slice(0, 3),
    xiEn: xiEn.slice(0, 3),
    jiZh: jiZh.slice(0, 3),
    jiEn: jiEn.slice(0, 3),
  }
}
