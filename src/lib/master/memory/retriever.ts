/**
 * Hybrid L2 Memory Retriever:
 *   1. Hard tenant + bi-temporal pre-filter (`userId` & `validTo IS NULL` unless historical)
 *   2. Parallel Dense Vector (OpenRouter embedding) + Lexical BM25-like token scoring
 *   3. Reciprocal Rank Fusion (`k = 60`)
 *   4. Composite Scoring:
 *        0.40 * Rel(RRF) + 0.20 * exp(-lambda * ageDays) + 0.20 * (conf * dur)
 *        + 0.12 * GraphProx + 0.08 * UserBoost
 *   5. Maximal Marginal Relevance (`MMR`, lambda = 0.7) for top-K diversity
 *   6. Trust-tagged XML Zone C formatting with explicit conflict-resolution precedence
 */

import { cosineSimilarity, embedText } from '@/lib/llm/embedding'
import { prisma } from '@/lib/prisma'
import { listUserMemories } from './store'
import {
  computeLexicalScore,
  extractSearchTokens,
  type AgentMemoryRecord,
  type MemoryCategory,
  type RetrievedMemory,
} from './types'

const RRF_K = 60
const MMR_LAMBDA = 0.7

/** Exponential recency decay rate (per day) tuned by memory category. */
const DECAY_LAMBDA_BY_CATEGORY: Record<MemoryCategory, number> = {
  preference: 0.001,
  negative_fact: 0.0005,
  constraint: 0.002,
  fact: 0.005,
  reading_conclusion: 0.015,
  ongoing_matter: 0.025,
}

export interface HybridRankOptions {
  queryText: string
  queryEmbedding?: readonly number[] | null
  activeSubjects?: readonly string[]
  topK?: number
  now?: Date
  /** When false (default), ignores memories with validTo != null. */
  includeHistorical?: boolean
}

function computeGraphProximity(
  rec: AgentMemoryRecord,
  activeSubjects: readonly string[],
  queryTokens: readonly string[],
): number {
  let prox = 0
  const subj = rec.subject.toLowerCase()
  for (const active of activeSubjects) {
    if (!active) continue
    const norm = active.toLowerCase()
    if (subj === norm || subj.includes(norm) || norm.includes(subj)) {
      prox = Math.max(prox, 1.0)
    }
  }
  if (prox < 1.0 && queryTokens.some((t) => subj.includes(t) || rec.predicate.includes(t))) {
    prox = Math.max(prox, 0.55)
  }
  return prox
}

function tokenJaccard(a: readonly string[], b: readonly string[]): number {
  if (a.length === 0 || b.length === 0) return 0
  const setA = new Set(a)
  let inter = 0
  for (const t of b) {
    if (setA.has(t)) inter += 1
  }
  const union = setA.size + new Set(b).size - inter
  return union > 0 ? inter / union : 0
}

/**
 * Pure deterministic hybrid ranking + RRF + MMR diversity selector.
 * Exported directly for longitudinal unit & golden evaluation testing.
 */
export function rankMemoriesHybrid(
  memories: readonly AgentMemoryRecord[],
  opts: HybridRankOptions,
): RetrievedMemory[] {
  const now = opts.now ?? new Date()
  const topK = opts.topK ?? 8
  const pool = opts.includeHistorical
    ? [...memories]
    : memories.filter((m) => m.validTo === null)

  if (pool.length === 0) return []

  const queryTokens = extractSearchTokens(opts.queryText)
  const qVec = opts.queryEmbedding ?? []
  const activeSubjects = opts.activeSubjects ?? []

  // 1. Score each record on both lexical & dense vector channels
  const scored = pool.map((record) => {
    const docTokens = record.keywords
      ? record.keywords.split(/\s+/).filter(Boolean)
      : extractSearchTokens(`${record.subject} ${record.predicate} ${record.content}`)

    const lexicalScore = computeLexicalScore(queryTokens, docTokens)
    const vectorScore =
      qVec.length > 0 && record.embedding.length === qVec.length
        ? Math.max(0, cosineSimilarity(qVec, record.embedding))
        : 0

    return { record, docTokens, lexicalScore, vectorScore }
  })

  // 2. Reciprocal Rank Fusion (k = 60) across lexical & vector rankings
  const byLexical = [...scored].sort((a, b) => b.lexicalScore - a.lexicalScore)
  const byVector = [...scored].sort((a, b) => b.vectorScore - a.vectorScore)

  const lexRank = new Map<string, number>()
  byLexical.forEach((item, idx) => lexRank.set(item.record.id, idx + 1))
  const vecRank = new Map<string, number>()
  byVector.forEach((item, idx) => vecRank.set(item.record.id, idx + 1))

  const hasVectorChannel = qVec.length > 0 && scored.some((s) => s.vectorScore > 0)
  const maxRrf = hasVectorChannel ? 2 / (RRF_K + 1) : 1 / (RRF_K + 1)

  const candidates = scored.map((item) => {
    const lR = lexRank.get(item.record.id) ?? scored.length
    const vR = vecRank.get(item.record.id) ?? scored.length
    const rrfRaw =
      (item.lexicalScore > 0 ? 1 / (RRF_K + lR) : 0) +
      (hasVectorChannel && item.vectorScore > 0 ? 1 / (RRF_K + vR) : 0)
    const relNorm = maxRrf > 0 ? Math.min(1, rrfRaw / maxRrf) : 0

    const ageDays = Math.max(
      0,
      (now.getTime() - new Date(item.record.updatedAt).getTime()) / (24 * 60 * 60 * 1000),
    )
    const lambda = DECAY_LAMBDA_BY_CATEGORY[item.record.category] ?? 0.01
    const recencyScore = Math.exp(-lambda * ageDays)

    const impDur = Math.min(
      1,
      item.record.confidence * item.record.durability +
        Math.min(0.15, (item.record.reinforcementCount - 1) * 0.03),
    )

    const graphProx = computeGraphProximity(item.record, activeSubjects, queryTokens)

    // Explicit user pins, user_explicit constraints, and negative_fact tombstones get boost
    const userBoost =
      item.record.userPinned || item.record.category === 'negative_fact'
        ? 1.0
        : item.record.trustLevel === 'user_explicit'
          ? 0.65
          : 0.2

    const score =
      0.4 * relNorm +
      0.2 * recencyScore +
      0.2 * impDur +
      0.12 * graphProx +
      0.08 * userBoost

    return {
      ...item,
      recencyScore,
      score,
    }
  })

  // Pre-select top 25 before MMR diversity filtering
  const topCandidates = candidates
    .sort((a, b) => b.score - a.score)
    .slice(0, 25)

  // 3. Maximal Marginal Relevance (MMR, lambda = 0.7) to drop near-duplicates
  const selected: typeof topCandidates = []
  const remaining = [...topCandidates]

  while (selected.length < topK && remaining.length > 0) {
    let bestIdx = 0
    let bestMmr = -Infinity

    for (let i = 0; i < remaining.length; i++) {
      const cand = remaining[i]
      let maxSimToSelected = 0
      for (const picked of selected) {
        const sim =
          cand.record.embedding.length > 0 &&
          cand.record.embedding.length === picked.record.embedding.length
            ? Math.max(0, cosineSimilarity(cand.record.embedding, picked.record.embedding))
            : tokenJaccard(cand.docTokens, picked.docTokens)
        if (sim > maxSimToSelected) maxSimToSelected = sim
      }
      const mmr = MMR_LAMBDA * cand.score - (1 - MMR_LAMBDA) * maxSimToSelected
      if (mmr > bestMmr) {
        bestMmr = mmr
        bestIdx = i
      }
    }

    selected.push(remaining.splice(bestIdx, 1)[0])
  }

  return selected.map((s) => ({
    record: s.record,
    score: s.score,
    lexicalScore: s.lexicalScore,
    vectorScore: s.vectorScore,
    recencyScore: s.recencyScore,
  }))
}

/**
 * End-to-end hybrid retrieval for a user query (with best-effort embedding + touch lastAccessedAt).
 */
export async function retrieveRelevantMemories(
  userId: string,
  queryText: string,
  opts: {
    topK?: number
    activeSubjects?: readonly string[]
    includeHistorical?: boolean
    skipEmbedding?: boolean
  } = {},
): Promise<RetrievedMemory[]> {
  try {
    const [memories, queryEmb] = await Promise.all([
      listUserMemories(userId, { includeHistorical: opts.includeHistorical ?? false }),
      opts.skipEmbedding || !queryText.trim() ? Promise.resolve(null) : embedText(queryText),
    ])
    if (memories.length === 0) return []

    const ranked = rankMemoriesHybrid(memories, {
      queryText,
      queryEmbedding: queryEmb?.vector ?? null,
      activeSubjects: opts.activeSubjects,
      topK: opts.topK ?? 8,
      includeHistorical: opts.includeHistorical,
    })

    // Best-effort touch lastAccessedAt (non-blocking)
    const ids = ranked.map((r) => r.record.id)
    if (ids.length > 0) {
      prisma.agentMemory
        .updateMany({ where: { id: { in: ids }, userId }, data: { lastAccessedAt: new Date() } })
        .catch(() => {})
    }

    return ranked
  } catch (err) {
    console.error('[memory/retriever] retrieveRelevantMemories failed:', err)
    return []
  }
}

/**
 * Formats retrieved L2 memories into a trust-separated XML block for Zone C.
 * Explicitly encodes conflict-resolution precedence:
 *   Current User Message > Live L4 DB Tool Results > L2 Negative Facts & User Explicit > Inferred Notes.
 */
export function formatRetrievedMemoriesForPrompt(
  items: readonly RetrievedMemory[],
  lang: 'zh-TW' | 'en',
): string | null {
  if (items.length === 0) return null

  const header =
    lang === 'en'
      ? '## Retrieved Long-Term Memories (L2 Semantic — On-Demand RAG)\nConflict rule: Current user messages and live DB tools ALWAYS override stored memories. Honor `negative_fact` entries strictly (do not revive retired preferences).'
      : '## 按需檢索的長期記憶（L2 語義記憶 · 僅作參考）\n衝突消解規則：當輪用戶發言與即時資料庫工具結果（生辰/命盤/黃曆）永遠優先於歷史記憶；嚴格遵守 `negative_fact`（已否決或禁忌事項絕不可重提）。'

  const xmlRows = items.map(({ record }) => {
    const status = record.validTo ? `superseded_at="${record.validTo.toISOString().slice(0, 10)}"` : 'status="active"'
    const prov = record.provenanceMessageId ? ` provenance="${record.provenanceMessageId}"` : ''
    return `  <memory id="${record.id}" category="${record.category}" subject="${record.subject}" predicate="${record.predicate}" trust="${record.trustLevel}" ${status}${prov}>${record.content}</memory>`
  })

  return [
    header,
    '<retrieved_memories>',
    ...xmlRows,
    '</retrieved_memories>',
  ].join('\n')
}
