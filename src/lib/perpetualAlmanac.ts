import { Solar, Lunar, LunarYear, HolidayUtil } from 'lunar-typescript'
import { getDailyAlmanac, type DailyHexagram } from './dailyAlmanac'

export const MIN_ALMANAC_YEAR = 1900
export const MAX_ALMANAC_YEAR = 2100

/**
 * Phrase-level Traditional Chinese overrides applied before single-character conversion
 * so context-sensitive words (e.g. 益后 vs 天后) convert accurately.
 */
const PHRASE_SIMP_TO_TRAD: ReadonlyArray<readonly [string, string]> = [
  ['益后', '益後'],
  ['元旦节', '元旦'],
  ['国庆节', '國慶節'],
  ['劳动节', '勞動節'],
  ['春节', '春節'],
  ['元宵节', '元宵節'],
  ['端午节', '端午節'],
  ['中秋节', '中秋節'],
  ['重阳节', '重陽節'],
  ['七夕节', '七夕'],
  ['腊八节', '臘八'],
  ['龙头节', '龍抬頭'],
  ['圣诞节', '聖誕節'],
  ['母亲节', '母親節'],
  ['父亲节', '父親節'],
  ['情人节', '情人節'],
  ['妇女节', '婦女節'],
  ['儿童节', '兒童節'],
  ['教师节', '教師節'],
  ['建党节', '建黨節'],
  ['建军节', '建軍節'],
  ['青年节', '青年節'],
  ['植树节', '植樹節'],
  ['愚人节', '愚人節'],
  ['感恩节', '感恩節'],
  ['万圣节前夜', '萬聖夜'],
  ['万圣节', '萬聖節'],
]

/**
 * Comprehensive single-character Simplified → Traditional mapping covering all
 * classical terms emitted by `lunar-typescript` across 1900–2100.
 */
const CHAR_SIMP_TO_TRAD: Record<string, string> = {
  坏: '壞',
  馀: '餘',
  马: '馬',
  龙: '龍',
  鸡: '雞',
  猪: '豬',
  绘: '繪',
  开: '開',
  发: '髮',
  厕: '廁',
  猎: '獵',
  殓: '殮',
  启: '啟',
  钻: '鑽',
  坟: '墳',
  门: '門',
  桥: '橋',
  剑: '劍',
  锋: '鋒',
  纳: '納',
  动: '動',
  种: '種',
  财: '財',
  进: '進',
  扫: '掃',
  结: '結',
  网: '網',
  会: '會',
  亲: '親',
  丧: '喪',
  头: '頭',
  斋: '齋',
  仓: '倉',
  盖: '蓋',
  订: '訂',
  机: '機',
  涧: '澗',
  闭: '閉',
  车: '車',
  帐: '帳',
  经: '經',
  络: '絡',
  织: '織',
  张: '張',
  挂: '掛',
  产: '產',
  满: '滿',
  补: '補',
  渔: '漁',
  蜡: '蠟',
  饰: '飾',
  墙: '牆',
  涂: '塗',
  养: '養',
  杨: '楊',
  执: '執',
  诸: '諸',
  庙: '廟',
  雳: '靂',
  针: '針',
  谢: '謝',
  长: '長',
  货: '貨',
  词: '詞',
  讼: '訟',
  灯: '燈',
  驿: '驛',
  钗: '釵',
  钏: '釧',
  佣: '傭',
  医: '醫',
  寿: '壽',
  炉: '爐',
  竖: '豎',
  惊: '驚',
  蛰: '蟄',
  学: '學',
  习: '習',
  艺: '藝',
  筑: '築',
  谷: '穀',
  问: '問',
  断: '斷',
  蚁: '蟻',
  归: '歸',
  闰: '閏',
  处: '處',
  宁: '寧',
  腊: '臘',
  仪: '儀',
  续: '續',
  鸣: '鳴',
  灾: '災',
  厌: '厭',
  摇: '搖',
  虚: '虛',
  东: '東',
  黄: '黃',
  节: '節',
  无: '無',
  见: '見',
  贵: '貴',
  厨: '廚',
  击: '擊',
  陈: '陳',
  酱: '醬',
  尝: '嘗',
  药: '藥',
  气: '氣',
  肠: '腸',
  库: '庫',
  难: '難',
  时: '時',
  败: '敗',
  复: '復',
  敌: '敵',
  强: '強',
  颠: '顛',
  圣: '聖',
  风: '風',
  阴: '陰',
  阳: '陽',
  驱: '驅',
  将: '將',
  触: '觸',
  祸: '禍',
  疮: '瘡',
  带: '帶',
  还: '還',
  乡: '鄉',
  匮: '匱',
  贼: '賊',
  宝: '寶',
  远: '遠',
  护: '護',
  记: '記',
  临: '臨',
  阵: '陣',
  际: '際',
  关: '關',
  湿: '濕',
  错: '錯',
  废: '廢',
  语: '語',
  妇: '婦',
  树: '樹',
  卫: '衛',
  鱼: '魚',
  闻: '聞',
  鸟: '鳥',
  冲: '沖',
  庆: '慶',
  国: '國',
  劳: '勞',
  诞: '誕',
  万: '萬',
  儿: '兒',
  师: '師',
  党: '黨',
  军: '軍',
  岁: '歲',
  实: '實',
  书: '書',
  历: '曆',
  双: '雙',
  鸡鸣: '雞鳴',
  丑: '丑',
}

export function toTraditionalText(text: string): string {
  if (!text) return ''
  let normalized = text
  for (const [src, dst] of PHRASE_SIMP_TO_TRAD) {
    if (normalized.includes(src)) {
      normalized = normalized.split(src).join(dst)
    }
  }
  let out = ''
  for (const ch of normalized) {
    out += CHAR_SIMP_TO_TRAD[ch] ?? ch
  }
  return out
}

export interface ShichenDetail {
  /** 0 (早子 00:00–00:59) through 12 (晚子 23:00–23:59). */
  index: number
  ganZhi: string
  branch: string
  luck: '吉' | '凶'
  timeRange: string
  yi: string[]
  ji: string[]
  chong: string
  sha: string
  tianShen: string
  tianShenType: '黃道' | '黑道'
}

export interface DeityDirections {
  yangGui: string
  yinGui: string
  xi: string
  fu: string
  cai: string
}

export interface PerpetualDayDetail {
  year: number
  month: number
  day: number
  dateKey: string
  weekdayIndex: number
  weekdayZh: string
  weekdayEn: string
  isoWeek: number
  lunarYearZh: string
  lunarMonthZh: string
  lunarDayZh: string
  zodiacYearZh: string
  ganZhiYear: string
  ganZhiMonth: string
  ganZhiDay: string
  zodiacYearExact: string
  zodiacMonth: string
  zodiacDay: string
  yi: string[]
  ji: string[]
  taiShen: string
  jiShen: string[]
  xiongSha: string[]
  directions: DeityDirections
  pengZuGan: string
  pengZuZhi: string
  naYin: string
  zhiXing: string
  chong: string
  sha: string
  tianShen: string
  tianShenType: '黃道' | '黑道'
  tianShenLuck: '吉' | '凶'
  isHuangDao: boolean
  solarTerm: string | null
  festivals: string[]
  shichenList: ShichenDetail[]
  /** Shao Yong Meihua Yishu date hexagram (梅花易數年月日起卦) for this solar date. */
  dailyHexagram: DailyHexagram
}

export interface PerpetualMonthCell {
  year: number
  month: number
  day: number
  dateKey: string
  inCurrentMonth: boolean
  isWeekend: boolean
  lunarLabel: string
  lunarLabelKind: 'festival' | 'solarTerm' | 'lunarMonth' | 'lunarDay'
  isHuangDao: boolean
  holidayStatus: 'rest' | 'work' | null
  matchesQuery: boolean
}

export interface AuspiciousQueryOption {
  /** Canonical Traditional Chinese Yi term (e.g. 嫁娶). */
  key: string
  labelZh: string
  labelEn: string
}

export interface YearJumpOption {
  dateKey: string
  year: number
  month: number
  day: number
  labelZh: string
  labelEn: string
  kind: 'festival' | 'solarTerm'
}

export const AUSPICIOUS_QUERY_OPTIONS: readonly AuspiciousQueryOption[] = [
  { key: '嫁娶', labelZh: '嫁娶婚禮', labelEn: 'Wedding' },
  { key: '入宅', labelZh: '搬家入宅', labelEn: 'Move In' },
  { key: '移徙', labelZh: '喬遷移徙', labelEn: 'Relocate' },
  { key: '開市', labelZh: '開業開市', labelEn: 'Grand Opening' },
  { key: '交易', labelZh: '簽約交易', labelEn: 'Sign & Trade' },
  { key: '出行', labelZh: '遠行出遊', labelEn: 'Travel' },
  { key: '動土', labelZh: '動土興工', labelEn: 'Groundbreaking' },
  { key: '修造', labelZh: '裝修修造', labelEn: 'Renovation' },
  { key: '祈福', labelZh: '祈福酬神', labelEn: 'Blessing' },
  { key: '訂盟', labelZh: '訂婚訂盟', labelEn: 'Engagement' },
  { key: '納財', labelZh: '納財進帳', labelEn: 'Wealth Intake' },
  { key: '安床', labelZh: '安床佈局', labelEn: 'Set Bed' },
  { key: '赴任', labelZh: '入職赴任', labelEn: 'Take Office' },
  { key: '安葬', labelZh: '安葬立碑', labelEn: 'Burial' },
  { key: '理髮', labelZh: '理髮沐浴', labelEn: 'Haircut' },
]

const WEEKDAY_ZH = ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六'] as const
const WEEKDAY_EN = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'] as const

/** Curated solar festivals displayed cleanly inside calendar cells (excludes noisy observance days). */
const CURATED_SOLAR_FESTIVALS = new Set([
  '元旦',
  '勞動節',
  '國慶節',
  '母親節',
  '父親節',
  '聖誕節',
  '情人節',
])

const SOLAR_TERM_EN: Record<string, string> = {
  小寒: 'Minor Cold',
  大寒: 'Major Cold',
  立春: 'Start of Spring',
  雨水: 'Rain Water',
  驚蟄: 'Awakening of Insects',
  春分: 'Spring Equinox',
  清明: 'Qingming',
  穀雨: 'Grain Rain',
  立夏: 'Start of Summer',
  小滿: 'Grain Buds',
  芒種: 'Grain in Ear',
  夏至: 'Summer Solstice',
  小暑: 'Minor Heat',
  大暑: 'Major Heat',
  立秋: 'Start of Autumn',
  處暑: 'End of Heat',
  白露: 'White Dew',
  秋分: 'Autumn Equinox',
  寒露: 'Cold Dew',
  霜降: 'Frost Descent',
  立冬: 'Start of Winter',
  小雪: 'Minor Snow',
  大雪: 'Major Snow',
  冬至: 'Winter Solstice',
}

export function formatDateKey(year: number, month: number, day: number): string {
  return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`
}

export function clampAlmanacYear(year: number): number {
  return Math.min(MAX_ALMANAC_YEAR, Math.max(MIN_ALMANAC_YEAR, year))
}

/**
 * ISO-8601 week number (1–53), matching classical Chinese almanac week numbering
 * (e.g. 2026-12-16 -> Week 51).
 */
export function getIsoWeekNumber(year: number, month: number, day: number): number {
  const date = new Date(Date.UTC(year, month - 1, day))
  const dayNum = date.getUTCDay() || 7
  date.setUTCDate(date.getUTCDate() + 4 - dayNum)
  const yearStart = new Date(Date.UTC(date.getUTCFullYear(), 0, 1))
  return Math.ceil(((date.getTime() - yearStart.getTime()) / 86400000 + 1) / 7)
}

/**
 * Maps a 24-hour clock hour (0–23) to `lunar.getTimes()` index (0=早子 .. 12=晚子).
 */
export function getCurrentShichenIndex(hour: number): number {
  const h = ((hour % 24) + 24) % 24
  if (h === 0) return 0
  if (h === 23) return 12
  return Math.floor((h + 1) / 2)
}

export function shiftSolarDate(
  year: number,
  month: number,
  day: number,
  deltaDays: number,
): { year: number; month: number; day: number } {
  const d = new Date(Date.UTC(year, month - 1, day + deltaDays))
  const nextYear = d.getUTCFullYear()
  if (nextYear < MIN_ALMANAC_YEAR) return { year: MIN_ALMANAC_YEAR, month: 1, day: 1 }
  if (nextYear > MAX_ALMANAC_YEAR) return { year: MAX_ALMANAC_YEAR, month: 12, day: 31 }
  return {
    year: nextYear,
    month: d.getUTCMonth() + 1,
    day: d.getUTCDate(),
  }
}

function normalizeYiJiList(items: string[], fallback: string): string[] {
  const cleaned = items
    .map((s) => toTraditionalText(s).trim())
    .filter((s) => s.length > 0 && s !== '無')
  return cleaned.length > 0 ? cleaned : [fallback]
}

function getCleanFestivals(solar: Solar, lunar: Lunar): string[] {
  const out: string[] = []
  for (const f of lunar.getFestivals()) {
    const trad = toTraditionalText(f)
    if (trad && !out.includes(trad)) out.push(trad)
  }
  for (const f of solar.getFestivals()) {
    const trad = toTraditionalText(f)
    if (trad && CURATED_SOLAR_FESTIVALS.has(trad) && !out.includes(trad)) {
      out.push(trad)
    }
  }
  return out
}

/**
 * Computes the complete classical Perpetual Almanac detail for any solar date (1900–2100).
 */
export function getPerpetualDayDetail(year: number, month: number, day: number): PerpetualDayDetail {
  const safeYear = clampAlmanacYear(year)
  const solar = Solar.fromYmd(safeYear, month, day)
  const lunar = solar.getLunar()

  const weekdayIndex = solar.getWeek()
  const rawMonthZh = toTraditionalText(lunar.getMonthInChinese())
  const lunarMonthZh = rawMonthZh.endsWith('月') ? rawMonthZh : `${rawMonthZh}月`
  const lunarDayZh = toTraditionalText(lunar.getDayInChinese())
  const tianShenType = toTraditionalText(lunar.getDayTianShenType()) === '黃道' ? '黃道' : '黑道'
  const tianShenLuck = toTraditionalText(lunar.getDayTianShenLuck()) === '吉' ? '吉' : '凶'

  const rawJieQi = lunar.getJieQi()
  const solarTerm = rawJieQi ? toTraditionalText(rawJieQi) : null
  const festivals = getCleanFestivals(solar, lunar)

  const shichenList: ShichenDetail[] = lunar.getTimes().map((t, index) => {
    const gz = toTraditionalText(t.getGanZhi())
    return {
      index,
      ganZhi: gz,
      branch: gz.slice(-1),
      luck: toTraditionalText(t.getTianShenLuck()) === '吉' ? '吉' : '凶',
      timeRange: `${t.getMinHm()}–${t.getMaxHm()}`,
      yi: normalizeYiJiList(t.getYi(), '諸事不宜'),
      ji: normalizeYiJiList(t.getJi(), '無'),
      chong: toTraditionalText(t.getChongDesc()),
      sha: toTraditionalText(t.getSha()),
      tianShen: toTraditionalText(t.getTianShen()),
      tianShenType: toTraditionalText(t.getTianShenType()) === '黃道' ? '黃道' : '黑道',
    }
  })

  return {
    year: solar.getYear(),
    month: solar.getMonth(),
    day: solar.getDay(),
    dateKey: formatDateKey(solar.getYear(), solar.getMonth(), solar.getDay()),
    weekdayIndex,
    weekdayZh: WEEKDAY_ZH[weekdayIndex] ?? '星期日',
    weekdayEn: WEEKDAY_EN[weekdayIndex] ?? 'Sunday',
    isoWeek: getIsoWeekNumber(solar.getYear(), solar.getMonth(), solar.getDay()),
    lunarYearZh: `${lunar.getYearInChinese()}年`,
    lunarMonthZh,
    lunarDayZh,
    zodiacYearZh: toTraditionalText(lunar.getYearShengXiao()),
    ganZhiYear: toTraditionalText(lunar.getYearInGanZhiExact()),
    ganZhiMonth: toTraditionalText(lunar.getMonthInGanZhiExact()),
    ganZhiDay: toTraditionalText(lunar.getDayInGanZhiExact()),
    zodiacYearExact: toTraditionalText(lunar.getYearShengXiaoExact()),
    zodiacMonth: toTraditionalText(lunar.getMonthShengXiao()),
    zodiacDay: toTraditionalText(lunar.getDayShengXiao()),
    yi: normalizeYiJiList(lunar.getDayYi(), '諸事不宜'),
    ji: normalizeYiJiList(lunar.getDayJi(), '無'),
    taiShen: toTraditionalText(lunar.getDayPositionTai()),
    jiShen: lunar.getDayJiShen().map((s) => toTraditionalText(s)).filter(Boolean),
    xiongSha: lunar.getDayXiongSha().map((s) => toTraditionalText(s)).filter(Boolean),
    directions: {
      yangGui: toTraditionalText(lunar.getDayPositionYangGuiDesc()),
      yinGui: toTraditionalText(lunar.getDayPositionYinGuiDesc()),
      xi: toTraditionalText(lunar.getDayPositionXiDesc()),
      fu: toTraditionalText(lunar.getDayPositionFuDesc()),
      cai: toTraditionalText(lunar.getDayPositionCaiDesc()),
    },
    pengZuGan: toTraditionalText(lunar.getPengZuGan()),
    pengZuZhi: toTraditionalText(lunar.getPengZuZhi()),
    naYin: toTraditionalText(lunar.getDayNaYin()),
    zhiXing: toTraditionalText(lunar.getZhiXing()),
    chong: toTraditionalText(lunar.getDayChongDesc()),
    sha: toTraditionalText(lunar.getDaySha()),
    tianShen: toTraditionalText(lunar.getDayTianShen()),
    tianShenType,
    tianShenLuck,
    isHuangDao: tianShenType === '黃道',
    solarTerm,
    festivals,
    shichenList,
    dailyHexagram: getDailyAlmanac(new Date(solar.getYear(), solar.getMonth() - 1, solar.getDay()))
      .dailyHexagram,
  }
}

/**
 * Builds the Sunday-first fixed 42-cell (6 rows × 7 columns) monthly calendar grid
 * for `(year, month)` so month-to-month navigation maintains constant height with zero layout shift.
 * Optionally highlights days whose `yi` list matches `auspiciousQuery`.
 */
export function getPerpetualMonthGrid(
  year: number,
  month: number,
  auspiciousQuery = '',
): PerpetualMonthCell[] {
  const safeYear = clampAlmanacYear(year)
  const firstSolar = Solar.fromYmd(safeYear, month, 1)
  const firstWeekday = firstSolar.getWeek() // 0 = Sunday .. 6 = Saturday
  // Always render 42 cells (6 rows × 7 columns) so the panel height never shifts between 5-week and 6-week months.
  const totalCells = 42
  const query = auspiciousQuery.trim()

  const cells: PerpetualMonthCell[] = []
  for (let i = 0; i < totalCells; i++) {
    const offset = i - firstWeekday
    const dateObj = new Date(Date.UTC(safeYear, month - 1, 1 + offset))
    const cy = dateObj.getUTCFullYear()
    const cm = dateObj.getUTCMonth() + 1
    const cd = dateObj.getUTCDate()
    const inCurrentMonth = cy === safeYear && cm === month

    const solar = Solar.fromYmd(cy, cm, cd)
    const lunar = solar.getLunar()
    const weekday = solar.getWeek()

    const rawJieQi = lunar.getJieQi()
    const solarTerm = rawJieQi ? toTraditionalText(rawJieQi) : null
    const lunarFestivals = lunar.getFestivals().map((f) => toTraditionalText(f)).filter(Boolean)
    const solarFestivals = solar
      .getFestivals()
      .map((f) => toTraditionalText(f))
      .filter((f) => CURATED_SOLAR_FESTIVALS.has(f))

    let lunarLabel = toTraditionalText(lunar.getDayInChinese())
    let lunarLabelKind: PerpetualMonthCell['lunarLabelKind'] = 'lunarDay'

    if (lunarFestivals[0]) {
      lunarLabel = lunarFestivals[0]
      lunarLabelKind = 'festival'
    } else if (solarTerm) {
      lunarLabel = solarTerm
      lunarLabelKind = 'solarTerm'
    } else if (solarFestivals[0]) {
      lunarLabel = solarFestivals[0]
      lunarLabelKind = 'festival'
    } else if (lunar.getDay() === 1) {
      const mZh = toTraditionalText(lunar.getMonthInChinese())
      lunarLabel = mZh.endsWith('月') ? mZh : `${mZh}月`
      lunarLabelKind = 'lunarMonth'
    }

    const holiday = HolidayUtil.getHoliday(cy, cm, cd)
    const holidayStatus: 'rest' | 'work' | null = holiday
      ? holiday.isWork()
        ? 'work'
        : 'rest'
      : null

    let matchesQuery = false
    if (query) {
      const yiTrad = lunar.getDayYi().map((item) => toTraditionalText(item))
      matchesQuery = yiTrad.includes(query)
    }

    cells.push({
      year: cy,
      month: cm,
      day: cd,
      dateKey: formatDateKey(cy, cm, cd),
      inCurrentMonth,
      isWeekend: weekday === 0 || weekday === 6,
      lunarLabel,
      lunarLabelKind,
      isHuangDao: toTraditionalText(lunar.getDayTianShenType()) === '黃道',
      holidayStatus,
      matchesQuery,
    })
  }

  return cells
}

/**
 * Returns major Chinese festivals & key 24 Solar Terms falling inside solar `year`
 * for the quick-jump dropdown.
 */
export function getYearHolidayJumpOptions(year: number): YearJumpOption[] {
  const safeYear = clampAlmanacYear(year)
  const items: YearJumpOption[] = []
  const seen = new Set<string>()

  const pushOption = (
    y: number,
    m: number,
    d: number,
    labelZh: string,
    labelEn: string,
    kind: 'festival' | 'solarTerm',
  ) => {
    if (y !== safeYear) return
    const dateKey = formatDateKey(y, m, d)
    const dedupe = `${dateKey}::${labelZh}`
    if (seen.has(dedupe)) return
    seen.add(dedupe)
    items.push({ dateKey, year: y, month: m, day: d, labelZh, labelEn, kind })
  }

  // Major fixed solar holidays
  pushOption(safeYear, 1, 1, '元旦', "New Year's Day", 'festival')
  pushOption(safeYear, 5, 1, '勞動節', 'Labour Day', 'festival')
  pushOption(safeYear, 10, 1, '國慶節', 'National Day', 'festival')

  // Major traditional lunar festivals in solar year
  const lunarFestivalSpecs: ReadonlyArray<readonly [number, number, string, string]> = [
    [1, 1, '春節', 'Lunar New Year'],
    [1, 15, '元宵節', 'Lantern Festival'],
    [5, 5, '端午節', 'Dragon Boat Festival'],
    [7, 7, '七夕', 'Qixi Festival'],
    [8, 15, '中秋節', 'Mid-Autumn Festival'],
    [9, 9, '重陽節', 'Double Ninth'],
    [12, 8, '臘八', 'Laba Festival'],
  ]

  for (const ly of [safeYear - 1, safeYear]) {
    for (const [lm, ld, zh, en] of lunarFestivalSpecs) {
      try {
        const s = Lunar.fromYmd(ly, lm, ld).getSolar()
        pushOption(s.getYear(), s.getMonth(), s.getDay(), zh, en, 'festival')
      } catch {
        // Ignore out-of-range edge years
      }
    }
    // Chuxi (New Year's Eve)
    try {
      const lunarYearObj = LunarYear.fromYear(ly)
      const twelfth = lunarYearObj.getMonth(12)
      if (twelfth) {
        const s = Lunar.fromYmd(ly, 12, twelfth.getDayCount()).getSolar()
        pushOption(s.getYear(), s.getMonth(), s.getDay(), '除夕', "Lunar New Year's Eve", 'festival')
      }
    } catch {
      // Ignore
    }
  }

  // All 24 Solar Terms falling inside safeYear (query mid-year + next-year anchor
  // because lunar-typescript's JieQi table keys late-December terms under the following lunar year).
  const anchorYears = [safeYear, safeYear + 1]
  for (const anchorY of anchorYears) {
    try {
      const table = Solar.fromYmd(anchorY, 6, 15).getLunar().getJieQiTable()
      for (const [rawName, solarObj] of Object.entries(table)) {
        if (!/[\u4e00-\u9fff]/.test(rawName)) continue
        const tradName = toTraditionalText(rawName)
        pushOption(
          solarObj.getYear(),
          solarObj.getMonth(),
          solarObj.getDay(),
          tradName,
          SOLAR_TERM_EN[tradName] ?? tradName,
          'solarTerm',
        )
      }
    } catch {
      // Ignore
    }
  }

  items.sort((a, b) => {
    if (a.dateKey !== b.dateKey) return a.dateKey.localeCompare(b.dateKey)
    return a.kind === 'festival' ? -1 : 1
  })

  return items
}
