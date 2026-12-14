/**
 * Pure deterministic chronological ordering for BaZi & ZiWei `keyPredictions`.
 *
 * LLMs frequently emit `keyPredictions` grouped by salience or current-year-first
 * (e.g. "38歲（2026年，當前）" before "28-30歲（2016-2018年）"). This utility parses
 * Chinese and English age/year labels and sorts predictions strictly from earliest
 * to latest while preserving original order on ties and never mutating the input.
 */

export interface KeyPredictionLike {
  age?: string
  ageRange?: string
  event?: string
  basis?: string
  reason?: string
}

interface ParsedTimelineKey {
  startYear: number | null
  endYear: number | null
  startAge: number | null
  endAge: number | null
  stageAge: number | null
}

const YEAR_RANGE_RE = /\b((?:19|20|21)\d{2})\s*[-–—~～至到]\s*((?:19|20|21)\d{2})\b/
const SINGLE_YEAR_RE = /\b((?:19|20|21)\d{2})\b/

// Matches age ranges like "28-32歲", "28～32岁", "Age 28-32", "Ages 28–32", "28-32 years"
const AGE_RANGE_ZH_RE = /(\d{1,3})\s*[-–—~～至到]\s*(\d{1,3})\s*(?:歲|岁)/
const AGE_RANGE_EN_RE = /\bages?\s*(\d{1,3})\s*[-–—~～to]+\s*(\d{1,3})\b/i
const AGE_RANGE_BARE_RE = /^(\d{1,3})\s*[-–—~～至到]\s*(\d{1,3})(?:\s|$|[（(·])/

// Matches single age like "36歲", "36岁", "Age 36", "36 years old"
const SINGLE_AGE_ZH_RE = /(\d{1,3})\s*(?:歲|岁)/
const SINGLE_AGE_EN_RE = /\bages?\s*(\d{1,3})\b|\b(\d{1,3})\s*(?:years?\s*old|yrs?\b)/i

const LIFE_STAGE_AGE_MAP: Array<{ pattern: RegExp; age: number }> = [
  { pattern: /童年|幼年|childhood/i, age: 10 },
  { pattern: /少年|teen|adolescen/i, age: 16 },
  { pattern: /早年|early\s*(?:life|years)/i, age: 22 },
  { pattern: /青年|twenties|youth|young\s*adult/i, age: 26 },
  { pattern: /壯年|壮年|thirties|prime\s*years/i, age: 35 },
  { pattern: /中晚年|late[- ]?mid/i, age: 58 },
  { pattern: /中年|midlife|middle\s*age|forties/i, age: 45 },
  { pattern: /晚年|老年|later\s*years|senior|retirement/i, age: 70 },
]

function validAge(n: number): boolean {
  return Number.isFinite(n) && n >= 0 && n <= 130
}

/**
 * Extracts start/end calendar year and start/end age from a prediction's `age` / `ageRange` string.
 */
export function parsePredictionTimeline(label: string): ParsedTimelineKey {
  const raw = (label || '').trim()
  if (!raw) {
    return { startYear: null, endYear: null, startAge: null, endAge: null, stageAge: null }
  }

  // 1. Extract calendar year (range first, then single 4-digit year)
  let startYear: number | null = null
  let endYear: number | null = null
  const yearRange = raw.match(YEAR_RANGE_RE)
  if (yearRange) {
    startYear = Number(yearRange[1])
    endYear = Number(yearRange[2])
  } else {
    const singleYear = raw.match(SINGLE_YEAR_RE)
    if (singleYear) {
      startYear = Number(singleYear[1])
      endYear = startYear
    }
  }

  // Strip 4-digit years before matching ages so years can never be misread as ages
  const withoutYears = raw.replace(/\b(?:19|20|21)\d{2}\b/g, ' ')

  // 2. Extract age (range first, then single age)
  let startAge: number | null = null
  let endAge: number | null = null

  const ageRangeMatch =
    withoutYears.match(AGE_RANGE_ZH_RE) ||
    withoutYears.match(AGE_RANGE_EN_RE) ||
    withoutYears.match(AGE_RANGE_BARE_RE)

  if (ageRangeMatch) {
    const a1 = Number(ageRangeMatch[1])
    const a2 = Number(ageRangeMatch[2])
    if (validAge(a1) && validAge(a2)) {
      startAge = Math.min(a1, a2)
      endAge = Math.max(a1, a2)
    }
  } else {
    const singleAgeZh = withoutYears.match(SINGLE_AGE_ZH_RE)
    const singleAgeEn = singleAgeZh ? null : withoutYears.match(SINGLE_AGE_EN_RE)
    const candidate = singleAgeZh
      ? Number(singleAgeZh[1])
      : singleAgeEn
      ? Number(singleAgeEn[1] ?? singleAgeEn[2])
      : Number.NaN
    if (validAge(candidate)) {
      startAge = candidate
      endAge = candidate
    }
  }

  // 3. Fallback life-stage keyword if no explicit numeric year or age was present
  let stageAge: number | null = null
  if (startYear === null && startAge === null) {
    for (const entry of LIFE_STAGE_AGE_MAP) {
      if (entry.pattern.test(raw)) {
        stageAge = entry.age
        break
      }
    }
  }

  return { startYear, endYear, startAge, endAge, stageAge }
}

/**
 * Returns a new array of predictions sorted chronologically (earliest to latest).
 *
 * - Normalizes mixed age-only and year-only entries onto one timeline whenever
 *   `birthYear` is supplied or can be inferred from any entry carrying both age & year.
 * - Uses stable tie-breaking (start -> end -> original index) and never mutates input.
 */
export function sortKeyPredictionsChronologically<T extends KeyPredictionLike>(
  predictions: readonly T[],
  options?: { birthYear?: number | null },
): T[] {
  if (!Array.isArray(predictions) || predictions.length <= 1) {
    return Array.isArray(predictions) ? [...predictions] : []
  }

  const parsed = predictions.map((item, index) => {
    const label = item?.age || item?.ageRange || ''
    return {
      item,
      index,
      timeline: parsePredictionTimeline(label),
    }
  })

  // Infer birthYear if not explicitly provided and any entry contains both age & year
  let inferredBirthYear: number | null =
    typeof options?.birthYear === 'number' && options.birthYear >= 1900 && options.birthYear <= 2150
      ? options.birthYear
      : null

  if (inferredBirthYear === null) {
    for (const entry of parsed) {
      const { startYear, startAge } = entry.timeline
      if (startYear !== null && startAge !== null) {
        inferredBirthYear = startYear - startAge
        break
      }
    }
  }

  // Determine unified sort scale:
  // - If we have a birthYear (known or inferred), convert every entry into a calendar year.
  // - Otherwise, if any entry has a numeric age/stage, prefer age scale; else year scale.
  const anyYear = parsed.some((p) => p.timeline.startYear !== null)
  const anyAge = parsed.some((p) => p.timeline.startAge !== null || p.timeline.stageAge !== null)

  const getSortTuple = (t: ParsedTimelineKey): [number, number] => {
    if (inferredBirthYear !== null) {
      if (t.startYear !== null) {
        return [t.startYear, t.endYear ?? t.startYear]
      }
      if (t.startAge !== null) {
        return [inferredBirthYear + t.startAge, inferredBirthYear + (t.endAge ?? t.startAge)]
      }
      if (t.stageAge !== null) {
        return [inferredBirthYear + t.stageAge, inferredBirthYear + t.stageAge]
      }
      return [Number.POSITIVE_INFINITY, Number.POSITIVE_INFINITY]
    }

    if (anyYear && !anyAge) {
      if (t.startYear !== null) return [t.startYear, t.endYear ?? t.startYear]
      return [Number.POSITIVE_INFINITY, Number.POSITIVE_INFINITY]
    }

    if (t.startAge !== null) {
      return [t.startAge, t.endAge ?? t.startAge]
    }
    if (t.stageAge !== null) {
      return [t.stageAge, t.stageAge]
    }
    if (t.startYear !== null) {
      return [t.startYear, t.endYear ?? t.startYear]
    }
    return [Number.POSITIVE_INFINITY, Number.POSITIVE_INFINITY]
  }

  return parsed
    .sort((a, b) => {
      const [aStart, aEnd] = getSortTuple(a.timeline)
      const [bStart, bEnd] = getSortTuple(b.timeline)
      if (aStart !== bStart) return aStart - bStart
      if (aEnd !== bEnd) return aEnd - bEnd
      return a.index - b.index
    })
    .map((entry) => entry.item)
}
