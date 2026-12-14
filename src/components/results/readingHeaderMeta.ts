import { SolarDay, SolarTime } from 'tyme4ts'
import { T } from '@/lib/i18n'

const CN_DIGITS = ['〇', '一', '二', '三', '四', '五', '六', '七', '八', '九']

const SHICHEN_BY_HOUR: { zh: string; en: string }[] = [
  { zh: '早子時', en: 'Early Zi' }, // 00
  { zh: '丑時', en: 'Chou' },       // 01
  { zh: '丑時', en: 'Chou' },       // 02
  { zh: '寅時', en: 'Yin' },        // 03
  { zh: '寅時', en: 'Yin' },        // 04
  { zh: '卯時', en: 'Mao' },        // 05
  { zh: '卯時', en: 'Mao' },        // 06
  { zh: '辰時', en: 'Chen' },       // 07
  { zh: '辰時', en: 'Chen' },       // 08
  { zh: '巳時', en: 'Si' },         // 09
  { zh: '巳時', en: 'Si' },         // 10
  { zh: '午時', en: 'Wu' },         // 11
  { zh: '午時', en: 'Wu' },         // 12
  { zh: '未時', en: 'Wei' },        // 13
  { zh: '未時', en: 'Wei' },        // 14
  { zh: '申時', en: 'Shen' },       // 15
  { zh: '申時', en: 'Shen' },       // 16
  { zh: '酉時', en: 'You' },        // 17
  { zh: '酉時', en: 'You' },        // 18
  { zh: '戌時', en: 'Xu' },         // 19
  { zh: '戌時', en: 'Xu' },         // 20
  { zh: '亥時', en: 'Hai' },        // 21
  { zh: '亥時', en: 'Hai' },        // 22
  { zh: '晚子時', en: 'Late Zi' },  // 23
]

const YAO_POS_ZH: Record<number, string> = {
  1: '初爻',
  2: '二爻',
  3: '三爻',
  4: '四爻',
  5: '五爻',
  6: '上爻',
}

export function formatYearCn(year: number): string {
  return String(year)
    .split('')
    .map((d) => CN_DIGITS[Number(d)] ?? d)
    .join('')
}

/**
 * Converts a solar `YYYY-MM-DD` date string into traditional Chinese lunar notation
 * matching ZiWei's `iztro` output (e.g. `一九八八年八月初七`).
 */
export function computeLunarDateStr(birthDate?: string, calendarType?: string): string {
  if (!birthDate || calendarType === 'lunar') return ''
  const m = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(birthDate.trim())
  if (!m) return ''
  try {
    const ld = SolarDay.fromYmd(parseInt(m[1], 10), parseInt(m[2], 10), parseInt(m[3], 10)).getLunarDay()
    const yrCn = formatYearCn(ld.getYear())
    const monthName = ld.getLunarMonth().getName().replace('闰', '閏')
    const dayName = ld.getName()
    return `${yrCn}年${monthName}${dayName}`
  } catch {
    return ''
  }
}

export interface ReadingDateTimeMeta {
  /** e.g. `2026年12月13日 01:32 · 丑時` */
  solarWithShichen: string
  /** e.g. `農曆二〇二六年十一月初五` */
  lunarLabel: string
  /** e.g. `丑時` */
  shichen: string
}

/**
 * Formats an event divination timestamp (`YYYY-MM-DDTHH:mm` or ISO string) into
 * human-readable solar date + clock time + traditional Shichen + Lunar date.
 */
export function formatReadingDateTimeMeta(
  rawDateTime: string | undefined | null,
  lang: string,
): ReadingDateTimeMeta | null {
  if (!rawDateTime || typeof rawDateTime !== 'string') return null
  const trimmed = rawDateTime.trim()
  if (!trimmed) return null

  const m = /^(\d{4})-(\d{1,2})-(\d{1,2})[T ](\d{1,2}):(\d{2})/.exec(trimmed)
  if (!m) return null

  const year = parseInt(m[1], 10)
  const month = parseInt(m[2], 10)
  const day = parseInt(m[3], 10)
  const hour = parseInt(m[4], 10)
  const minute = parseInt(m[5], 10)
  if (hour < 0 || hour > 23 || minute < 0 || minute > 59) return null

  const hh = String(hour).padStart(2, '0')
  const mm = String(minute).padStart(2, '0')
  const sc = SHICHEN_BY_HOUR[hour]
  const shichen = sc ? T(lang, sc.zh, sc.en) : ''
  const solarDate = T(
    lang,
    `${year}年${month}月${day}日`,
    `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`,
  )
  const solarWithShichen = `${solarDate} ${hh}:${mm}${shichen ? `（${shichen}）` : ''}`

  let lunarLabel = ''
  try {
    const ld = SolarTime.fromYmdHms(year, month, day, hour, minute, 0).getLunarHour().getLunarDay()
    const yrCn = formatYearCn(ld.getYear())
    const monthName = ld.getLunarMonth().getName().replace('闰', '閏')
    const dayName = ld.getName()
    lunarLabel = `${T(lang, '農曆', 'Lunar ')}${yrCn}年${monthName}${dayName}`
  } catch {
    lunarLabel = ''
  }

  return { solarWithShichen, lunarLabel, shichen }
}

/** Formats changing line numbers `[1, 4]` → `初爻、四爻動` / `Lines 1, 4 changing`. */
export function formatChangingYaoLabel(positions: number[], lang: string): string {
  const unique = Array.from(new Set(positions.filter((n) => Number.isInteger(n) && n >= 1 && n <= 6))).sort((a, b) => a - b)
  if (unique.length === 0) return T(lang, '靜卦無動爻', 'No changing lines')
  return T(
    lang,
    `${unique.map((n) => YAO_POS_ZH[n] || `第${n}爻`).join('、')}動`,
    `Changing: Line ${unique.join(', ')}`,
  )
}

/** Truncates long owner/background text cleanly for single-line title metadata. */
export function truncateMetaSnippet(text: string | undefined | null, maxLen = 36): string {
  if (!text || typeof text !== 'string') return ''
  const clean = text.replace(/\s+/g, ' ').trim()
  if (!clean) return ''
  return clean.length > maxLen ? `${clean.slice(0, maxLen).trim()}…` : clean
}
