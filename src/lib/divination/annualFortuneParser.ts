import { jsonrepair } from 'jsonrepair'
import type { AnnualFortuneYear } from '@/types/divination'

function isValidFortuneItem(item: unknown): item is AnnualFortuneYear {
  if (!item || typeof item !== 'object') return false
  const obj = item as Record<string, unknown>
  return (
    (typeof obj.year === 'number' || typeof obj.year === 'string') &&
    (typeof obj.fortune === 'string' || typeof obj.theme === 'string')
  )
}

function unwrapArray(parsed: unknown): AnnualFortuneYear[] | null {
  if (Array.isArray(parsed)) {
    const valid = parsed.filter(isValidFortuneItem)
    return valid.length > 0 ? valid : null
  }
  if (parsed && typeof parsed === 'object') {
    const arr = Object.values(parsed as Record<string, unknown>).find(v => Array.isArray(v))
    if (Array.isArray(arr)) {
      const valid = arr.filter(isValidFortuneItem)
      return valid.length > 0 ? valid : null
    }
  }
  return null
}

/**
 * Salvages complete top-level `{ ... }` fortune objects from a truncated JSON array
 * (for example, when an LLM hits `finish_reason=length` mid-way through item #9).
 */
function salvageObjectsFromTruncatedText(text: string): AnnualFortuneYear[] | null {
  const startIdx = text.indexOf('[')
  if (startIdx < 0) return null

  const items: AnnualFortuneYear[] = []
  let depth = 0
  let inString = false
  let escaped = false
  let objStart = -1

  for (let i = startIdx + 1; i < text.length; i++) {
    const ch = text[i]
    if (inString) {
      if (escaped) {
        escaped = false
      } else if (ch === '\\') {
        escaped = true
      } else if (ch === '"') {
        inString = false
      }
      continue
    }

    if (ch === '"') {
      inString = true
    } else if (ch === '{') {
      if (depth === 0) objStart = i
      depth++
    } else if (ch === '}') {
      depth--
      if (depth === 0 && objStart >= 0) {
        const slice = text.slice(objStart, i + 1)
        try {
          const parsed = JSON.parse(slice)
          if (isValidFortuneItem(parsed)) items.push(parsed)
        } catch {
          try {
            const repaired = JSON.parse(jsonrepair(slice))
            if (isValidFortuneItem(repaired)) items.push(repaired)
          } catch {
            // Skip irredeemable fragment
          }
        }
        objStart = -1
      }
    }
  }

  return items.length > 0 ? items : null
}

/**
 * Fault-tolerant extractor for 10-year annual fortune JSON responses.
 * Accepts `{ fortunes: [...] }`, bare `[...]`, fenced markdown JSON, slightly
 * malformed JSON (via `jsonrepair`), and even truncated arrays.
 */
export function extractAnnualFortuneArray(rawText: string): AnnualFortuneYear[] | null {
  if (!rawText || !rawText.trim()) return null

  const cleaned = rawText
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim()

  // 1. Direct JSON.parse
  try {
    const parsed = JSON.parse(cleaned)
    const arr = unwrapArray(parsed)
    if (arr) return arr
  } catch {
    // fall through
  }

  // 2. jsonrepair on full string
  try {
    const repaired = JSON.parse(jsonrepair(cleaned))
    const arr = unwrapArray(repaired)
    if (arr) return arr
  } catch {
    // fall through
  }

  // 3. Regex match for array block + jsonrepair
  const match = cleaned.match(/\[\s*\{[\s\S]*\}\s*\]/)
  if (match) {
    try {
      const mParsed = JSON.parse(jsonrepair(match[0]))
      const arr = unwrapArray(mParsed)
      if (arr) return arr
    } catch {
      // fall through
    }
  }

  // 4. Truncated-output salvage: recover every complete JSON object before cutoff
  return salvageObjectsFromTruncatedText(cleaned)
}
