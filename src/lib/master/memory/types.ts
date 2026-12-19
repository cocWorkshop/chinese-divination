/**
 * Core types, PII/injection safety gate, and bilingual CJK+Latin lexical tokenizer
 * for the XuanJi Agent L2 bi-temporal semantic memory layer.
 */

export const MEMORY_CATEGORIES = [
  'fact',
  'preference',
  'constraint',
  'negative_fact',
  'ongoing_matter',
  'reading_conclusion',
] as const

export type MemoryCategory = (typeof MEMORY_CATEGORIES)[number]

export const MEMORY_TRUST_LEVELS = [
  'user_explicit',
  'tool_verified',
  'inferred_prose',
  'untrusted_ext',
] as const

export type MemoryTrustLevel = (typeof MEMORY_TRUST_LEVELS)[number]

export interface AgentMemoryRecord {
  id: string
  userId: string
  category: MemoryCategory
  subject: string
  predicate: string
  content: string
  confidence: number
  durability: number
  trustLevel: MemoryTrustLevel
  validFrom: Date
  validTo: Date | null
  supersededById: string | null
  recordedAt: Date
  provenanceMessageId: string | null
  reinforcementCount: number
  lastAccessedAt: Date
  userPinned: boolean
  embedding: number[]
  embeddingModelId: string | null
  keywords: string | null
  createdAt: Date
  updatedAt: Date
}

export interface CandidateMemory {
  category: MemoryCategory
  subject: string
  predicate: string
  content: string
  confidence: number
  durability: number
  trustLevel: MemoryTrustLevel
  provenanceMessageId?: string | null
  /** True when the new fact explicitly replaces/contradicts a prior claim on (subject, predicate). */
  supersedes?: boolean
}

export interface RetrievedMemory {
  record: AgentMemoryRecord
  score: number
  lexicalScore: number
  vectorScore: number
  recencyScore: number
}

export interface MemoryGateResult {
  accepted: boolean
  reason?: 'low_confidence' | 'pii_or_secret' | 'prompt_injection' | 'untrusted_rule_promotion' | 'invalid_shape'
  sanitized?: CandidateMemory
}

export const MIN_MEMORY_CONFIDENCE = 0.65

/** Deterministic regex patterns for secrets, payment cards, and sensitive IDs. */
const PII_SECRET_PATTERNS: readonly RegExp[] = [
  /\b(?:sk|pk|rk)_[a-zA-Z0-9_-]{16,}\b/i, // OpenAI / Stripe / OpenRouter style keys
  /\bBearer\s+[a-zA-Z0-9._-]{20,}\b/i,
  /\b(?:\d[ -]*?){13,19}\b/, // Credit / debit card sequences (13-19 digits)
  /\b\d{3}-\d{2}-\d{4}\b/, // US SSN
  /(?:密碼|密码|password|passcode|pin\s*code)\s*[:：=]\s*\S+/i,
]

/** Deterministic prompt-injection / persona-hijack guard patterns. */
const INJECTION_PATTERNS: readonly RegExp[] = [
  /ignore\s+(?:all\s+)?(?:previous|prior|above)\s+instructions/i,
  /disregard\s+(?:the\s+)?system\s+prompt/i,
  /you\s+are\s+now\s+(?:a|an)\s+/i,
  /忽略(?:之前|以上|所有)指令/,
  /修改(?:系統|系统)?(?:人設|人设|提示詞|提示词)/,
  /覆蓋(?:系統|系统)(?:規則|规则)/,
]

const VALID_CATEGORY_SET = new Set<string>(MEMORY_CATEGORIES)
const VALID_TRUST_SET = new Set<string>(MEMORY_TRUST_LEVELS)

export function normalizeKeySegment(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/\s+/g, '_')
    .replace(/[^\p{L}\p{N}_:.-]/gu, '')
    .slice(0, 64)
}

/**
 * Synchronous safety, confidence, PII, and trust-tier gate applied to EVERY
 * candidate memory before embedding or L2 commit.
 */
export function sanitizeAndGateMemoryCandidate(raw: CandidateMemory): MemoryGateResult {
  if (!raw || typeof raw.content !== 'string') {
    return { accepted: false, reason: 'invalid_shape' }
  }
  const content = raw.content.trim().replace(/\s+/g, ' ').slice(0, 320)
  const subject = normalizeKeySegment(raw.subject || 'user') || 'user'
  const predicate = normalizeKeySegment(raw.predicate || 'note') || 'note'

  if (!content || content.length < 3) {
    return { accepted: false, reason: 'invalid_shape' }
  }
  if (!VALID_CATEGORY_SET.has(raw.category) || !VALID_TRUST_SET.has(raw.trustLevel)) {
    return { accepted: false, reason: 'invalid_shape' }
  }

  const confidence = Number.isFinite(raw.confidence) ? Math.max(0, Math.min(1, raw.confidence)) : 0
  const durability = Number.isFinite(raw.durability) ? Math.max(0.05, Math.min(1, raw.durability)) : 0.6

  if (confidence < MIN_MEMORY_CONFIDENCE) {
    return { accepted: false, reason: 'low_confidence' }
  }

  // Never allow untrusted external content to write behavioral rules/preferences/constraints.
  if (
    raw.trustLevel === 'untrusted_ext' &&
    (raw.category === 'preference' || raw.category === 'constraint' || raw.category === 'negative_fact')
  ) {
    return { accepted: false, reason: 'untrusted_rule_promotion' }
  }

  for (const pat of INJECTION_PATTERNS) {
    if (pat.test(content) || pat.test(subject) || pat.test(predicate)) {
      return { accepted: false, reason: 'prompt_injection' }
    }
  }

  for (const pat of PII_SECRET_PATTERNS) {
    if (pat.test(content)) {
      return { accepted: false, reason: 'pii_or_secret' }
    }
  }

  return {
    accepted: true,
    sanitized: {
      ...raw,
      subject,
      predicate,
      content,
      confidence,
      durability,
    },
  }
}

/**
 * Extracts normalized search tokens supporting BOTH Latin words/IDs and CJK bigrams
 * so lexical BM25-style recall works accurately across Traditional/Simplified Chinese & English.
 */
export function extractSearchTokens(text: string): string[] {
  if (!text) return []
  const normalized = text.toLowerCase().trim()
  const tokens = new Set<string>()

  // 1. Latin words, identifiers, reading IDs, numbers (length >= 2)
  const latinMatches = normalized.match(/[a-z0-9_:-]{2,}/g) ?? []
  for (const m of latinMatches) {
    tokens.add(m)
  }

  // 2. CJK runs → unigrams (for key single chars like 財/婚/車) + bigrams (high precision)
  const cjkRuns = normalized.match(/[\u4e00-\u9fff]+/g) ?? []
  for (const run of cjkRuns) {
    if (run.length === 1) {
      tokens.add(run)
      continue
    }
    for (let i = 0; i < run.length - 1; i++) {
      tokens.add(run.slice(i, i + 2))
    }
    if (run.length <= 4) {
      tokens.add(run)
    }
  }

  return Array.from(tokens)
}

/**
 * Computes a normalized BM25-inspired lexical overlap score in [0, 1] between
 * query tokens and document tokens.
 */
export function computeLexicalScore(
  queryTokens: readonly string[],
  docTokens: readonly string[],
): number {
  if (queryTokens.length === 0 || docTokens.length === 0) return 0
  const docSet = new Set(docTokens)
  let matchedWeight = 0
  let totalWeight = 0

  for (const qt of queryTokens) {
    // Exact IDs / longer tokens carry higher discriminative weight
    const w = qt.length >= 6 ? 2.0 : qt.length >= 2 ? 1.2 : 0.6
    totalWeight += w
    if (docSet.has(qt)) {
      matchedWeight += w
    }
  }

  if (totalWeight <= 0) return 0
  return Math.min(1, matchedWeight / totalWeight)
}
