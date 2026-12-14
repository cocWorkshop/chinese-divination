import { SolarDay } from 'tyme4ts'
import { lookupHexagramByLines, lookupHexagramByNumber, type HexagramEntry } from './ichingCalculator'

export interface DailyHexagram {
  /** King Wen sequence number (1–64). */
  number: number
  /** Canonical full name (e.g. 乾為天, 澤水困). */
  name: string
  /** Official Unicode Yijing hexagram symbol (U+4DC0–U+4DFF). */
  symbol: string
  /** Plain-language 8-character daily takeaway (白話提要). */
  summary: string
  /** Canonical 《周易》卦辭. */
  judgment: string
  /** Canonical 《大象》 concise essence. */
  image: string
}

export interface DailyAlmanacData {
  solarDate: string
  lunarDate: string
  /** Solar-term-aligned Year / Month / Day SixtyCycle pillars. */
  ganZhi: string
  solarTerm?: string
  /** Real Meihua Yishu date hexagram (梅花易數年月日起卦) from all 64 hexagrams. */
  dailyHexagram: DailyHexagram
  /** Authentic traditional almanac recommends (黃曆所宜) in Traditional Chinese. */
  yi: string[]
  /** Authentic traditional almanac avoids (黃曆所忌) in Traditional Chinese. */
  ji: string[]
  /** Real Day Heaven-Stem Five Element (日干五行: 金/木/水/火/土). */
  dominantElement: string
  /** Real Day SixtyCycle NaYin (值日納音, e.g. 石榴木). */
  nayin: string
  /** Real Twelve Day Officers (建除十二神, e.g. 成). */
  duty: string
}

/**
 * Exact Simplified → Traditional Chinese mapping covering all terms emitted by
 * `tyme4ts` almanac APIs (recommends, avoids, NaYin, Twelve Officers, solar terms,
 * and lunar month/day names).
 */
const SIMP_TO_TRAD: Record<string, string> = {
  坏: '壞',
  馀: '餘',
  马: '馬',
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
}

export function toTraditionalAlmanacText(text: string): string {
  let out = ''
  for (const ch of text) {
    out += SIMP_TO_TRAD[ch] ?? ch
  }
  return out
}

/**
 * Xiantian Bagua (先天八卦數 1–8) bottom-to-top binary line patterns:
 * 1=乾, 2=兌, 3=離, 4=震, 5=巽, 6=坎, 7=艮, 8=坤
 */
const XIANTIAN_TRIGRAM_LINES: Record<number, readonly [number, number, number]> = {
  1: [1, 1, 1], // 乾
  2: [1, 1, 0], // 兌
  3: [1, 0, 1], // 離
  4: [1, 0, 0], // 震
  5: [0, 1, 1], // 巽
  6: [0, 1, 0], // 坎
  7: [0, 0, 1], // 艮
  8: [0, 0, 0], // 坤
}

/**
 * Concise plain-language 8-character takeaways for all 64 King Wen hexagrams,
 * faithfully grounded in each hexagram's classical theme so visitors understand
 * today's hexagram at a glance.
 */
const HEXAGRAM_PLAIN_SUMMARIES: Record<number, string> = {
  1: '積極進取，大膽開局',
  2: '穩紮穩打，包容承載',
  3: '起步維艱，先立根基',
  4: '虛心請教，釐清方向',
  5: '蓄力待發，伺機而動',
  6: '避免硬碰，以和為貴',
  7: '整頓紀律，統籌全局',
  8: '廣結善緣，凝聚人心',
  9: '小步累積，不急求成',
  10: '謹慎行事，循規守分',
  11: '運勢通達，順勢推進',
  12: '時機未至，低調守成',
  13: '志同道合，合作共贏',
  14: '資源豐足，善用優勢',
  15: '保持謙遜，長遠得利',
  16: '順勢而為，提振士氣',
  17: '隨機應變，順應時勢',
  18: '整頓舊弊，重新出發',
  19: '好局漸近，把握良機',
  20: '冷靜觀察，看清大局',
  21: '果斷除障，打破僵局',
  22: '注重細節，適度修飾',
  23: '防微杜漸，保本為先',
  24: '谷底回暖，轉機初現',
  25: '順其自然，切忌妄動',
  26: '厚積薄發，儲備實力',
  27: '謹言慎行，調養身心',
  28: '壓力偏大，量力而行',
  29: '遇險不亂，穩步渡關',
  30: '思路清晰，展現所長',
  31: '真誠相待，容易共鳴',
  32: '持之以恆，貴在堅持',
  33: '暫避鋒芒，以退為進',
  34: '氣勢正盛，切忌衝動',
  35: '步步高升，利於展現',
  36: '暫藏鋒芒，內明外斂',
  37: '穩固內部，家和事興',
  38: '求同存異，化解分歧',
  39: '前路受阻，宜尋貴人',
  40: '壓力舒緩，迎刃而解',
  41: '適度取捨，減法更輕',
  42: '正向增長，利於拓展',
  43: '當斷則斷，果決前行',
  44: '突發變數，保持警覺',
  45: '聚人氣場，適合協作',
  46: '穩步向上，漸入佳境',
  47: '逆境守心，蓄勢待轉',
  48: '深耕本業，細水長流',
  49: '破舊立新，主動求變',
  50: '格局成形，穩重掌局',
  51: '突生變動，臨危不亂',
  52: '適時止步，靜心沉澱',
  53: '循序漸進，水到渠成',
  54: '莫貪急利，看清底線',
  55: '正值高峰，居安思危',
  56: '變動出行，低調安穩',
  57: '柔和溝通，以柔克剛',
  58: '氣氛融洽，利於交流',
  59: '打破隔閡，重整人心',
  60: '拿捏分寸，適可而止',
  61: '以誠服人，互信生力',
  62: '宜做小事，不宜冒進',
  63: '階段收成，防範鬆懈',
  64: '尚未定局，謹慎收尾',
}

function toDailyHexagram(entry: HexagramEntry): DailyHexagram {
  return {
    number: entry.number,
    name: entry.fullName,
    symbol: String.fromCodePoint(0x4dc0 + entry.number - 1),
    summary: HEXAGRAM_PLAIN_SUMMARIES[entry.number] ?? '靜觀其變，順勢而為',
    judgment: entry.judgment,
    image: entry.image,
  }
}

/** Complete 64 King Wen hexagrams backed by canonical 通行本《周易》 data. */
export const DAILY_HEXAGRAMS: DailyHexagram[] = Array.from({ length: 64 }, (_, i) =>
  toDailyHexagram(lookupHexagramByNumber(i + 1)),
)

/**
 * Computes today's 100% deterministic classical Chinese almanac & Meihua date
 * hexagram directly from `tyme4ts` and the canonical 64-hexagram library.
 */
export function getDailyAlmanac(dateInput?: Date): DailyAlmanacData {
  const d = dateInput || new Date()
  const year = d.getFullYear()
  const month = d.getMonth() + 1
  const day = d.getDate()

  let solarDay: SolarDay
  try {
    solarDay = SolarDay.fromYmd(year, month, day)
  } catch {
    solarDay = SolarDay.fromYmd(2026, 9, 13)
  }

  const lunarDay = solarDay.getLunarDay()
  const lunarMonth = lunarDay.getLunarMonth()
  const sixtyCycleDay = solarDay.getSixtyCycleDay()

  // True solar-term-aligned Year / Month / Day SixtyCycle pillars
  const scYear = sixtyCycleDay.getYear().getName()
  const scMonth = sixtyCycleDay.getMonth().getName()
  const scDay = sixtyCycleDay.getSixtyCycle().getName()

  const ganZhi = `${scYear}年 ${scMonth}月 ${scDay}日`
  const lunarDate = toTraditionalAlmanacText(`${lunarMonth.getName()}${lunarDay.getName()}`)
  const termDay = solarDay.getTermDay()
  const solarTerm = termDay ? toTraditionalAlmanacText(termDay.getName()) : undefined

  // Real Day Stem Five Element, 60-Jiazi NaYin, and Twelve Day Officers
  const dayCycle = sixtyCycleDay.getSixtyCycle()
  const dominantElement = dayCycle.getHeavenStem().getElement().getName()
  const nayin = toTraditionalAlmanacText(dayCycle.getSound().getName())
  const duty = toTraditionalAlmanacText(sixtyCycleDay.getDuty().getName())

  // Authentic traditional almanac Recommends (宜) & Avoids (忌)
  const rawYi = sixtyCycleDay
    .getRecommends()
    .map((item) => toTraditionalAlmanacText(item.getName()))
    .slice(0, 4)
  const yi = rawYi.length > 0 ? rawYi : ['諸事不宜']

  const rawJi = sixtyCycleDay
    .getAvoids()
    .map((item) => toTraditionalAlmanacText(item.getName()))
    .slice(0, 4)
  const ji = rawJi.length > 0 ? rawJi : ['無']

  // Classical Shao Yong Meihua Yishu Date Hexagram (梅花易數年月日起卦)
  // Upper = (年支數 + 農曆月數) mod 8; Lower = (年支數 + 農曆月數 + 農曆日數) mod 8
  const yearBranchNum = sixtyCycleDay.getYear().getEarthBranch().getIndex() + 1
  const lunarMonthNum = Math.abs(lunarMonth.getMonth())
  const lunarDayNum = lunarDay.getDay()
  const upperIdx = (yearBranchNum + lunarMonthNum) % 8 || 8
  const lowerIdx = (yearBranchNum + lunarMonthNum + lunarDayNum) % 8 || 8
  const hexEntry = lookupHexagramByLines([
    ...XIANTIAN_TRIGRAM_LINES[lowerIdx],
    ...XIANTIAN_TRIGRAM_LINES[upperIdx],
  ])
  const dailyHexagram = toDailyHexagram(hexEntry)

  const solarDate = `${year}年${month}月${day}日`

  return {
    solarDate,
    lunarDate,
    ganZhi,
    solarTerm,
    dailyHexagram,
    yi,
    ji,
    dominantElement,
    nayin,
    duty,
  }
}
