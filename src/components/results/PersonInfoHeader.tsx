'use client'

import { useMemo } from 'react'
import { useLang } from '../LanguageContext'
import { T, langKey } from '@/lib/i18n'
import { DivinationIcon } from '@/components/DivinationIcons'
import { OUTCOME_BADGE, TI_YONG_BADGE, resolveLuckyColorStyle } from './resultTheme'
import {
  computeLunarDateStr,
  formatReadingDateTimeMeta,
  formatChangingYaoLabel,
  truncateMetaSnippet,
} from './readingHeaderMeta'

const typeLabels: Record<string, { 'zh-TW': string; en: string }> = {
  bazi: { 'zh-TW': '八字命理', en: 'BaZi' },
  iching: { 'zh-TW': '易經占卜', en: 'I Ching' },
  liuyao: { 'zh-TW': '六爻占卜', en: 'Liu Yao' },
  ziwei: { 'zh-TW': '紫微斗數', en: 'Zi Wei' },
  qimen: { 'zh-TW': '奇門遁甲', en: 'Qi Men' },
  meihua: { 'zh-TW': '梅花易數', en: 'Mei Hua' },
  fengshui: { 'zh-TW': '風水佈局', en: 'Feng Shui' },
  other: { 'zh-TW': '其他', en: 'Others' },
}

const relationLabels: Record<string, { zh: string; en: string }> = {
  spouse: { zh: '配偶', en: 'Spouse' }, father: { zh: '父親', en: 'Father' },
  mother: { zh: '母親', en: 'Mother' }, son: { zh: '兒子', en: 'Son' },
  daughter: { zh: '女兒', en: 'Daughter' }, brother: { zh: '兄弟', en: 'Brother' },
  sister: { zh: '姐妹', en: 'Sister' }, friend: { zh: '朋友', en: 'Friend' },
  other: { zh: '其他', en: 'Other' },
}

const shortGenderLabels: Record<string, { zh: string; en: string }> = {
  male: { zh: '男', en: 'Male' },
  female: { zh: '女', en: 'Female' },
}

const destinyGenderPrefix: Record<string, { zh: string; en: string }> = {
  male: { zh: '乾造', en: 'Male Chart' },
  female: { zh: '坤造', en: 'Female Chart' },
}

const timeLabels: Record<string, string> = {
  zi: '子時 (23:00-01:00)', zi_early: '早子時 (00:00-01:00)', zi_late: '晚子時 (23:00-00:00)',
  chou: '丑時 (01:00-03:00)', yin: '寅時 (03:00-05:00)', mao: '卯時 (05:00-07:00)',
  chen: '辰時 (07:00-09:00)', si: '巳時 (09:00-11:00)', wu: '午時 (11:00-13:00)', wei: '未時 (13:00-15:00)',
  shen: '申時 (15:00-17:00)', you: '酉時 (17:00-19:00)', xu: '戌時 (19:00-21:00)', hai: '亥時 (21:00-23:00)',
}

const shortTimeLabels: Record<string, string> = {
  zi: '子時', zi_early: '早子時', zi_late: '晚子時',
  chou: '丑時', yin: '寅時', mao: '卯時',
  chen: '辰時', si: '巳時', wu: '午時', wei: '未時',
  shen: '申時', you: '酉時', xu: '戌時', hai: '亥時',
}

export interface PersonBirthInfo {
  birthDate?: string
  birthTime?: string
  gender?: string
  calendarType?: string
  birthPlace?: string
  exactTime?: string
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type ParsedResult = Record<string, any>

function safeParseResult(raw?: string | null): ParsedResult | null {
  if (!raw || typeof raw !== 'string') return null
  try {
    const cleaned = raw.trim().replace(/^```json\n?/, '').replace(/\n?```$/, '')
    const obj = JSON.parse(cleaned)
    return obj && typeof obj === 'object' ? (obj as ParsedResult) : null
  } catch {
    return null
  }
}

function formatBirthDateText(birthDate: string, calendarType: string | undefined, lang: string): string {
  const m = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(birthDate.trim())
  const base = m && lang !== 'en'
    ? `${m[1]}年${parseInt(m[2], 10)}月${parseInt(m[3], 10)}日`
    : birthDate
  return `${base}${calendarType === 'lunar' ? T(lang, '（農曆）', ' (Lunar)') : ''}`
}

export default function PersonInfoHeader({
  readingType,
  targetType,
  familyMember,
  question,
  birthInfo,
  inputData,
  createdAt,
  result,
}: {
  readingType?: string
  targetType?: string
  familyMember?: { relation: string; name: string | null } | null
  /** Kept for caller compatibility; never displayed as page headline or subtitle. */
  subjectName?: string | null
  question?: string | null
  birthInfo?: PersonBirthInfo | null
  /** Raw form inputs (readingDateTime, direction, yearBuilt, ownerInfo, num1/num2, etc.) for event divinations. */
  inputData?: Record<string, unknown> | null
  createdAt?: string
  result?: string | null
}) {
  const { lang } = useLang()
  const parsed = useMemo(() => safeParseResult(result), [result])

  const effectiveType = (parsed?.paipanOnly && typeof parsed?.type === 'string' ? parsed.type : null)
    || (readingType === 'other' && parsed?.meihuaChart ? 'meihua' : readingType)
    || ''

  const hasBirth = !!(birthInfo && (birthInfo.birthDate || birthInfo.birthTime || birthInfo.gender || birthInfo.birthPlace))
  const cleanQuestion = question?.trim() || ''
  if (!effectiveType && !cleanQuestion && !hasBirth && !createdAt) return null

  const typeLabel = effectiveType ? (typeLabels[effectiveType]?.[langKey(lang)] || effectiveType) : ''
  const dateText = createdAt ? new Date(createdAt).toLocaleDateString(T(lang, 'zh-TW', 'en-US')) : ''
  const shortTime = birthInfo?.exactTime || (birthInfo?.birthTime ? (shortTimeLabels[birthInfo.birthTime] || timeLabels[birthInfo.birthTime] || birthInfo.birthTime) : '')
  const shortGender = birthInfo?.gender ? T(lang, shortGenderLabels[birthInfo.gender]?.zh, shortGenderLabels[birthInfo.gender]?.en) : ''
  const birthDateFormatted = birthInfo?.birthDate ? formatBirthDateText(birthInfo.birthDate, birthInfo.calendarType, lang) : ''

  const strInput = (key: string): string => {
    const v = inputData?.[key]
    return typeof v === 'string' ? v.trim() : ''
  }
  const readingTimeMeta = formatReadingDateTimeMeta(strInput('readingDateTime'), lang)

  let headline = ''
  const metaParts: string[] = []
  let statusBadge: { text: string; cls: string } | null = null

  if (effectiveType === 'bazi') {
    const p = parsed?.pillars
    const hasPillars = Boolean(p?.year?.stem && p?.month?.stem && p?.day?.stem && p?.hour?.stem)
    const prefix = birthInfo?.gender
      ? T(lang, destinyGenderPrefix[birthInfo.gender]?.zh, destinyGenderPrefix[birthInfo.gender]?.en)
      : T(lang, '八字命盤', 'BaZi Chart')

    if (hasPillars) {
      const gzStr = T(
        lang,
        `${p.year.stem}${p.year.branch}年 ${p.month.stem}${p.month.branch}月 ${p.day.stem}${p.day.branch}日 ${p.hour.stem}${p.hour.branch}時`,
        `${p.year.stem}${p.year.branch} · ${p.month.stem}${p.month.branch} · ${p.day.stem}${p.day.branch} · ${p.hour.stem}${p.hour.branch}`,
      )
      headline = `${prefix} · ${gzStr}`
    } else if (birthDateFormatted) {
      headline = [prefix, birthDateFormatted, shortTime].filter(Boolean).join(' · ')
    } else {
      headline = cleanQuestion || typeLabel
    }

    if (birthDateFormatted || shortTime) {
      metaParts.push([birthDateFormatted, shortTime].filter(Boolean).join(' '))
    }
    const baziLunar = (typeof parsed?.lunarDate === 'string' && parsed.lunarDate.trim())
      ? parsed.lunarDate.trim()
      : computeLunarDateStr(birthInfo?.birthDate, birthInfo?.calendarType)
    if (baziLunar) {
      metaParts.push(`${T(lang, '農曆', 'Lunar ')}${baziLunar}`)
    }
    if (shortGender) metaParts.push(shortGender)
    if (birthInfo?.birthPlace || parsed?.trueSolarTime?.correctedTime) {
      const tst = parsed?.trueSolarTime
      const tstSuffix = tst?.correctedTime
        ? T(
            lang,
            `（真太陽時 ${tst.correctedTime}${typeof tst.correctionMinutes === 'number' && tst.correctionMinutes !== 0 ? ` · ${tst.correctionMinutes > 0 ? '+' : ''}${tst.correctionMinutes}分` : ''}）`,
            ` (True Solar ${tst.correctedTime})`,
          )
        : ''
      metaParts.push(`${birthInfo?.birthPlace || ''}${tstSuffix}`.trim())
    }
    if (parsed?.formation?.name) {
      statusBadge = {
        text: String(parsed.formation.name),
        cls: 'border-amber-700/25 dark:border-amber-400/30 bg-amber-700/10 dark:bg-amber-400/15 text-amber-800 dark:text-amber-300',
      }
    }
  } else if (effectiveType === 'ziwei') {
    const zc = parsed?.ziweiChart || {}
    const titleParts: string[] = []
    if (zc.fiveElementsClass) titleParts.push(String(zc.fiveElementsClass))
    if (zc.soul) titleParts.push(`${T(lang, '命主', 'Soul ')}${zc.soul}`)
    if (zc.body) titleParts.push(`${T(lang, '身主', 'Body ')}${zc.body}`)

    if (titleParts.length > 0) {
      headline = titleParts.join(' · ')
    } else if (birthDateFormatted) {
      headline = [birthDateFormatted, shortTime, shortGender].filter(Boolean).join(' · ')
    } else {
      headline = cleanQuestion || typeLabel
    }

    if (birthDateFormatted || shortTime) {
      metaParts.push([birthDateFormatted, shortTime].filter(Boolean).join(' '))
    }
    const ziweiLunar = zc.lunarDate || computeLunarDateStr(birthInfo?.birthDate, birthInfo?.calendarType)
    if (ziweiLunar) {
      metaParts.push(`${T(lang, '農曆', 'Lunar ')}${ziweiLunar}`)
    }
    if (zc.gender || shortGender) {
      metaParts.push(String(zc.gender || shortGender))
    }
    if (birthInfo?.birthPlace) {
      metaParts.push(birthInfo.birthPlace)
    }

    if (parsed?.formation?.name || parsed?.formation?.level) {
      const rawName = String(parsed.formation.name || '')
      const conciseName = rawName.split(/[・·]/)[0]?.trim() || rawName
      const lvl = parsed.formation.level ? String(parsed.formation.level) : ''
      const badgeTxt = [conciseName, lvl].filter(Boolean).join(' · ')
      const isHigh = lvl.includes('上')
      const isLow = lvl.includes('下') || lvl.includes('凶')
      statusBadge = {
        text: badgeTxt,
        cls: isHigh
          ? 'border-emerald-700/25 dark:border-emerald-400/30 bg-emerald-700/10 dark:bg-emerald-400/15 text-emerald-800 dark:text-emerald-300'
          : isLow
          ? 'border-rose-700/25 dark:border-rose-400/30 bg-rose-700/10 dark:bg-rose-400/15 text-rose-800 dark:text-rose-300'
          : 'border-amber-700/25 dark:border-amber-400/30 bg-amber-700/10 dark:bg-amber-400/15 text-amber-800 dark:text-amber-300',
      }
    }
  } else if (effectiveType === 'liuyao') {
    const origName = parsed?.originalHexagram?.fullName
    const chgName = parsed?.changedHexagram?.fullName
    const hexSummary = origName ? `${origName}${chgName ? ` → ${chgName}` : ''}` : ''
    headline = cleanQuestion || hexSummary || typeLabel

    if (readingTimeMeta) {
      metaParts.push(readingTimeMeta.solarWithShichen)
      if (readingTimeMeta.lunarLabel) metaParts.push(readingTimeMeta.lunarLabel)
    }
    if (cleanQuestion && hexSummary) metaParts.push(hexSummary)
    if (Array.isArray(parsed?.changingLines)) {
      metaParts.push(formatChangingYaoLabel(parsed.changingLines as number[], lang))
    }
    if (strInput('liuyaoLines')) {
      metaParts.push(T(lang, '銅錢搖卦', 'Coin Cast'))
    } else if (strInput('hexagram')) {
      metaParts.push(`${T(lang, '指定卦', 'Selected')}：${strInput('hexagram')}`)
    }

    if (parsed?.outcome) {
      const oc = String(parsed.outcome)
      statusBadge = { text: oc, cls: OUTCOME_BADGE[oc] || OUTCOME_BADGE['中'] }
    }
  } else if (effectiveType === 'iching') {
    const origName = parsed?.hexagram?.chineseName || parsed?.hexagram?.name
    const varName = parsed?.variant?.chineseName || parsed?.variant?.name
    const hexSummary = origName ? `${origName}${varName ? ` → ${varName}` : ''}` : ''
    headline = cleanQuestion || hexSummary || typeLabel

    if (readingTimeMeta) {
      metaParts.push(readingTimeMeta.solarWithShichen)
      if (readingTimeMeta.lunarLabel) metaParts.push(readingTimeMeta.lunarLabel)
    }
    if (cleanQuestion && hexSummary) metaParts.push(hexSummary)
    const changingNums: number[] = Array.isArray(parsed?.changingLineNumbers)
      ? (parsed.changingLineNumbers as number[])
      : Array.isArray(parsed?.changingLines)
      ? (parsed.changingLines as { position?: number }[])
          .map((l) => (typeof l?.position === 'number' ? l.position : -1))
          .filter((n) => n >= 1)
      : []
    if (parsed?.changingLineNumbers !== undefined || parsed?.changingLines !== undefined) {
      metaParts.push(formatChangingYaoLabel(changingNums, lang))
    }
    if (strInput('ichingLines')) {
      metaParts.push(T(lang, '銅錢起卦', 'Coin Cast'))
    } else if (strInput('hexagram')) {
      metaParts.push(`${T(lang, '指定卦', 'Selected')}：${strInput('hexagram')}`)
    }

    if (parsed?.outcome) {
      const oc = String(parsed.outcome)
      statusBadge = { text: oc, cls: OUTCOME_BADGE[oc] || OUTCOME_BADGE['中'] }
    }
  } else if (effectiveType === 'meihua') {
    const mc = parsed?.meihuaChart
    const hexSummary = mc?.benGua?.name
      ? `${mc.benGua.name}${mc?.bianGua?.name ? ` → ${mc.bianGua.name}` : ''}`
      : ''
    headline = cleanQuestion || hexSummary || typeLabel

    if (readingTimeMeta) {
      metaParts.push(readingTimeMeta.solarWithShichen)
      if (readingTimeMeta.lunarLabel) metaParts.push(readingTimeMeta.lunarLabel)
    } else if (mc?.lunarYear && mc?.lunarMonth && mc?.lunarDay) {
      metaParts.push(`${T(lang, '農曆', 'Lunar')} ${mc.lunarYear}/${mc.lunarMonth}/${mc.lunarDay}`)
    }
    if (cleanQuestion && hexSummary) metaParts.push(hexSummary)

    const method = strInput('meihuaMethod')
    const num1 = strInput('num1')
    const num2 = strInput('num2')
    if (method === 'numbers' && (num1 || num2)) {
      metaParts.push(T(lang, `數字起卦（${[num1, num2].filter(Boolean).join('、')}）`, `Numbers (${[num1, num2].filter(Boolean).join(', ')})`))
    } else if (method === 'time') {
      metaParts.push(T(lang, '時間起卦', 'Time Cast'))
    }
    if (mc) {
      if (mc.upperNum != null && mc.lowerNum != null) {
        metaParts.push(T(lang, `上卦${mc.upperNum} · 下卦${mc.lowerNum}`, `Upper ${mc.upperNum} · Lower ${mc.lowerNum}`))
      }
      if (mc.changingLine != null) {
        metaParts.push(formatChangingYaoLabel([Number(mc.changingLine)], lang))
      }
    }
    const rel = mc?.tiYongRelation ? String(mc.tiYongRelation) : ''
    const oc = parsed?.outcome ? String(parsed.outcome) : ''
    const badgeTxt = [rel, oc].filter(Boolean).join(' · ')
    if (badgeTxt) {
      statusBadge = {
        text: badgeTxt,
        cls: TI_YONG_BADGE[rel] || OUTCOME_BADGE[oc] || OUTCOME_BADGE['中'],
      }
    }
  } else if (effectiveType === 'qimen') {
    const qc = parsed?.qimenChart || parsed?.qimen
    headline = cleanQuestion || qc?.roundLabel || typeLabel
    if (readingTimeMeta) {
      metaParts.push(readingTimeMeta.solarWithShichen)
    }
    if (qc) {
      const gz = [qc.year, qc.month, qc.day, qc.hour].filter(Boolean).join(' ')
      if (gz) metaParts.push(gz)
      if (qc.solarTerm) metaParts.push(String(qc.solarTerm))
      if (qc.zhiFu) metaParts.push(`${T(lang, '值符', 'Duty Star')} ${qc.zhiFu}${qc.zhiFuPalace ? `（${qc.zhiFuPalace}）` : ''}`)
      if (qc.zhiShi) metaParts.push(`${T(lang, '值使', 'Duty Door')} ${qc.zhiShi}${qc.zhiShiPalace ? `（${qc.zhiShiPalace}）` : ''}`)
    }
    const roundLabel = qc?.roundLabel ? String(qc.roundLabel) : ''
    const oc = parsed?.outcome ? String(parsed.outcome) : ''
    const badgeTxt = [cleanQuestion ? roundLabel : '', oc].filter(Boolean).join(' · ')
    if (badgeTxt) {
      statusBadge = { text: badgeTxt, cls: OUTCOME_BADGE[oc] || OUTCOME_BADGE['中'] }
    }
  } else if (effectiveType === 'fengshui') {
    const fc = parsed?.fengshuiChart
    const facingDir = fc?.facing || strInput('direction')
    const axisLabel = fc?.sitting && facingDir
      ? T(lang, `坐${fc.sitting}向${facingDir}`, `Sit ${fc.sitting} · Face ${facingDir}`)
      : facingDir
      ? T(lang, `朝向 ${facingDir}`, `Facing ${facingDir}`)
      : ''
    headline = cleanQuestion || axisLabel || T(lang, '玄空飛星風水格局', 'Flying Star Feng Shui')
    if (fc?.sitting && facingDir) {
      metaParts.push(T(lang, `坐${fc.sitting} → 向${facingDir}`, `Sit ${fc.sitting} → Face ${facingDir}`))
    } else if (facingDir) {
      metaParts.push(T(lang, `朝向 ${facingDir}`, `Facing ${facingDir}`))
    }
    const yearBuilt = strInput('yearBuilt')
    if (yearBuilt) {
      metaParts.push(T(lang, `建於 ${yearBuilt} 年`, `Built ${yearBuilt}`))
    }
    if (fc?.periodLabel) metaParts.push(String(fc.periodLabel))
    const ownerSnippet = truncateMetaSnippet(strInput('ownerInfo'), 32)
    if (ownerSnippet) {
      metaParts.push(`${T(lang, '宅主', 'Owner')}：${ownerSnippet}`)
    }
    if (fc?.periodLabel || fc?.analysis) {
      const formTag = fc.analysis?.shuangWang
        ? T(lang, '雙星到向', 'Double Timely')
        : fc.analysis?.wangShan && fc.analysis?.wangXiang
        ? T(lang, '旺山旺向', 'Prosperous Axis')
        : fc.analysis?.shanShuiTong
        ? T(lang, '上山下水', 'Reversed')
        : ''
      const badgeTxt = [fc.periodLabel, formTag].filter(Boolean).join(' · ')
      if (badgeTxt) {
        statusBadge = {
          text: badgeTxt,
          cls: fc.analysis?.shanShuiTong
            ? 'border-rose-700/25 dark:border-rose-400/30 bg-rose-700/10 dark:bg-rose-400/15 text-rose-800 dark:text-rose-300'
            : 'border-emerald-700/25 dark:border-emerald-400/30 bg-emerald-700/10 dark:bg-emerald-400/15 text-emerald-800 dark:text-emerald-300',
        }
      }
    }
  } else {
    headline = cleanQuestion || typeLabel
    if (readingTimeMeta) {
      metaParts.push(readingTimeMeta.solarWithShichen)
      if (readingTimeMeta.lunarLabel) metaParts.push(readingTimeMeta.lunarLabel)
    }
    if (parsed?.outcome) {
      const oc = String(parsed.outcome)
      statusBadge = { text: oc, cls: OUTCOME_BADGE[oc] || OUTCOME_BADGE['中'] }
    }
  }

  const luckyInfo = parsed?.luckyInfo as {
    colors?: string[]
    directions?: string[]
    timing?: string
    direction?: string
  } | undefined
  const luckyColors = Array.isArray(luckyInfo?.colors)
    ? luckyInfo.colors.filter((c): c is string => typeof c === 'string' && c.trim().length > 0)
    : []
  const luckyPlainItems: { label: string; value: string }[] = []
  if (Array.isArray(luckyInfo?.directions) && luckyInfo.directions.length > 0) {
    luckyPlainItems.push({ label: T(lang, '吉方位', 'Auspicious Directions'), value: luckyInfo.directions.join('、') })
  }
  if (typeof luckyInfo?.timing === 'string' && luckyInfo.timing.trim()) {
    luckyPlainItems.push({ label: T(lang, '吉時', 'Auspicious Time'), value: luckyInfo.timing.trim() })
  }
  if (typeof luckyInfo?.direction === 'string' && luckyInfo.direction.trim()) {
    luckyPlainItems.push({ label: T(lang, '吉方', 'Auspicious Direction'), value: luckyInfo.direction.trim() })
  }
  const hasLuckyRow = luckyColors.length > 0 || luckyPlainItems.length > 0

  return (
    <header className="mb-6">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5 text-xs">
        <div className="inline-flex flex-wrap items-center gap-2">
          {effectiveType && (
            <span className="inline-flex items-center gap-1.5 text-gold font-medium">
              <DivinationIcon type={effectiveType} size={14} className="text-gold" />
              <span>{typeLabel}</span>
            </span>
          )}
          {effectiveType && dateText && (
            <span className="text-[var(--card-border)]" aria-hidden="true">·</span>
          )}
          {dateText && (
            <span className="text-[var(--text-muted)]">{dateText}</span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {targetType === 'family' && familyMember && (
            <span className="px-2.5 py-0.5 rounded-full bg-gold/10 border border-gold/20 text-gold text-xs font-serif">
              {T(
                lang,
                `為${relationLabels[familyMember.relation]?.zh || familyMember.relation}${familyMember.name ? `（${familyMember.name}）` : ''}`,
                `For ${relationLabels[familyMember.relation]?.en || familyMember.relation}${familyMember.name ? ` (${familyMember.name})` : ''}`
              )}
            </span>
          )}
          {statusBadge && (
            <span className={`px-2.5 py-0.5 rounded-full border text-xs font-serif font-medium ${statusBadge.cls}`}>
              {statusBadge.text}
            </span>
          )}
        </div>
      </div>

      {headline && (
        <h1 className="font-serif text-xl sm:text-[1.7rem] font-normal tracking-tight leading-snug text-[var(--text-primary)]">
          {headline}
        </h1>
      )}

      {metaParts.length > 0 && (
        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 mt-2 text-xs text-[var(--text-muted)]">
          {metaParts.map((part, idx) => (
            <span key={idx} className="inline-flex items-center gap-2.5">
              {idx > 0 && <span className="opacity-45" aria-hidden="true">·</span>}
              <span>{part}</span>
            </span>
          ))}
        </div>
      )}

      {hasLuckyRow && (
        <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 mt-2.5 text-xs">
          {luckyColors.length > 0 && (
            <span className="inline-flex flex-wrap items-center gap-x-2.5 gap-y-1">
              <span className="text-[var(--text-muted)]">{T(lang, '幸運色', 'Lucky Colors')}</span>
              {luckyColors.map((color, idx) => {
                const style = resolveLuckyColorStyle(color)
                return (
                  <span key={`${color}-${idx}`} className={`inline-flex items-center gap-1 font-medium ${style.text}`}>
                    <span className={`w-2 h-2 rounded-full flex-shrink-0 ${style.dot}`} aria-hidden="true" />
                    <span>{color}</span>
                  </span>
                )
              })}
            </span>
          )}
          {luckyPlainItems.map((item, idx) => (
            <span key={idx} className="inline-flex items-center gap-1.5">
              <span className="text-[var(--text-muted)]">{item.label}</span>
              <span className="text-[var(--text-primary)] font-medium">{item.value}</span>
            </span>
          ))}
        </div>
      )}
    </header>
  )
}
