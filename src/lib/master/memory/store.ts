/**
 * L2 Bi-Temporal Semantic Memory Store (`AgentMemory` table).
 *
 * Implements:
 * - Gated writes with PII/injection/confidence rejection
 * - Entity-key `(subject, predicate)` + dense cosine (`>= 0.88`) deduplication
 * - Bi-temporal superseding (`validTo = now`, `supersededById = newId`) instead of destructive overwrites
 * - `negative_fact` tombstones that retire conflicting prior preferences/facts
 * - User-facing inspection, pinning, single-item deletion, and cascading forget-all (GDPR/PIPEDA)
 */

import { prisma } from '@/lib/prisma'
import { cosineSimilarity, embedText } from '@/lib/llm/embedding'
import {
  extractSearchTokens,
  sanitizeAndGateMemoryCandidate,
  type AgentMemoryRecord,
  type CandidateMemory,
  type MemoryCategory,
  type MemoryTrustLevel,
} from './types'

export const DEDUP_COSINE_THRESHOLD = 0.88

export interface CommitMemoriesResult {
  inserted: number
  reinforced: number
  superseded: number
  rejected: number
}

function toRecord(row: {
  id: string
  userId: string
  category: string
  subject: string
  predicate: string
  content: string
  confidence: number
  durability: number
  trustLevel: string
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
}): AgentMemoryRecord {
  return {
    ...row,
    category: row.category as MemoryCategory,
    trustLevel: row.trustLevel as MemoryTrustLevel,
  }
}

/**
 * Loads all active (or including historical) L2 memories for a user.
 */
export async function listUserMemories(
  userId: string,
  options: { includeHistorical?: boolean; category?: MemoryCategory; limit?: number } = {},
): Promise<AgentMemoryRecord[]> {
  try {
    const rows = await prisma.agentMemory.findMany({
      where: {
        userId,
        ...(options.includeHistorical ? {} : { validTo: null }),
        ...(options.category ? { category: options.category } : {}),
      },
      orderBy: [{ userPinned: 'desc' }, { updatedAt: 'desc' }],
      take: options.limit ?? 300,
    })
    return rows.map(toRecord)
  } catch (err) {
    console.error('[memory/store] listUserMemories failed:', err)
    return []
  }
}

/**
 * Pure conflict/dedup decision helper (unit-testable without a database).
 */
export function resolveMemoryWriteAction(
  candidate: CandidateMemory,
  candidateEmbedding: readonly number[],
  activeMemories: readonly AgentMemoryRecord[],
):
  | { action: 'reinforce'; target: AgentMemoryRecord }
  | { action: 'supersede'; targets: AgentMemoryRecord[] }
  | { action: 'insert' } {
  const sameKey = activeMemories.filter(
    (m) => m.subject === candidate.subject && m.predicate === candidate.predicate,
  )

  // 1. Negative fact tombstone retires any conflicting active facts on the same subject+predicate
  if (candidate.category === 'negative_fact') {
    const exactExistingTombstone = sameKey.find(
      (m) =>
        m.category === 'negative_fact' &&
        m.content.toLowerCase() === candidate.content.toLowerCase(),
    )
    if (exactExistingTombstone) {
      return { action: 'reinforce', target: exactExistingTombstone }
    }
    if (sameKey.length > 0) {
      return { action: 'supersede', targets: sameKey }
    }
    return { action: 'insert' }
  }

  // 2. Exact content match on same entity → reinforce
  const exactMatch = sameKey.find(
    (m) => m.content.toLowerCase() === candidate.content.toLowerCase(),
  )
  if (exactMatch) {
    return { action: 'reinforce', target: exactMatch }
  }

  // 3. Semantic near-duplicate via embedding similarity (>= 0.88)
  if (candidateEmbedding.length > 0) {
    let bestSim = 0
    let bestRow: AgentMemoryRecord | null = null
    for (const m of activeMemories) {
      if (m.category === 'negative_fact') continue
      if (m.embedding.length !== candidateEmbedding.length) continue
      const sim = cosineSimilarity(candidateEmbedding, m.embedding)
      if (sim > bestSim) {
        bestSim = sim
        bestRow = m
      }
    }
    if (bestRow && bestSim >= DEDUP_COSINE_THRESHOLD) {
      if (candidate.supersedes) {
        return { action: 'supersede', targets: [bestRow] }
      }
      return { action: 'reinforce', target: bestRow }
    }
  }

  // 4. Same (subject, predicate) with updated content → bi-temporal supersede
  if (sameKey.length > 0) {
    // Do not let an inferred prose note overwrite an active user_explicit negative_fact tombstone
    const activeTombstone = sameKey.find(
      (m) => m.category === 'negative_fact' && m.trustLevel === 'user_explicit',
    )
    if (activeTombstone && candidate.trustLevel !== 'user_explicit') {
      return { action: 'reinforce', target: activeTombstone }
    }
    return { action: 'supersede', targets: sameKey }
  }

  return { action: 'insert' }
}

/**
 * Runs candidate memories through the safety gate, embeds accepted items via the
 * admin-configured embedding model, resolves dedup/conflicts bi-temporally, and commits.
 */
export async function commitGatedMemories(
  userId: string,
  candidates: readonly CandidateMemory[],
  opts: { skipEmbedding?: boolean } = {},
): Promise<CommitMemoriesResult> {
  const result: CommitMemoriesResult = {
    inserted: 0,
    reinforced: 0,
    superseded: 0,
    rejected: 0,
  }
  if (candidates.length === 0) return result

  const activeMemories = await listUserMemories(userId, { includeHistorical: false })
  const now = new Date()

  for (const raw of candidates) {
    const gated = sanitizeAndGateMemoryCandidate(raw)
    if (!gated.accepted || !gated.sanitized) {
      result.rejected += 1
      continue
    }
    const cand = gated.sanitized
    const indexText = `${cand.subject} ${cand.predicate} ${cand.content}`
    const keywords = extractSearchTokens(indexText).join(' ')
    const emb = opts.skipEmbedding ? null : await embedText(indexText)
    const vector = emb?.vector ?? []
    const embeddingModelId = emb?.model ?? null

    const decision = resolveMemoryWriteAction(cand, vector, activeMemories)

    try {
      if (decision.action === 'reinforce') {
        const updated = await prisma.agentMemory.update({
          where: { id: decision.target.id },
          data: {
            reinforcementCount: { increment: 1 },
            confidence: Math.max(decision.target.confidence, cand.confidence),
            lastAccessedAt: now,
            ...(vector.length > 0 && decision.target.embedding.length === 0
              ? { embedding: vector, embeddingModelId }
              : {}),
          },
        })
        const idx = activeMemories.findIndex((m) => m.id === updated.id)
        if (idx >= 0) activeMemories[idx] = toRecord(updated)
        result.reinforced += 1
        continue
      }

      const created = await prisma.agentMemory.create({
        data: {
          userId,
          category: cand.category,
          subject: cand.subject,
          predicate: cand.predicate,
          content: cand.content,
          confidence: cand.confidence,
          durability: cand.durability,
          trustLevel: cand.trustLevel,
          validFrom: now,
          validTo: null,
          recordedAt: now,
          provenanceMessageId: cand.provenanceMessageId ?? null,
          embedding: vector,
          embeddingModelId,
          keywords,
        },
      })

      if (decision.action === 'supersede' && decision.targets.length > 0) {
        const targetIds = decision.targets.map((t) => t.id)
        await prisma.agentMemory.updateMany({
          where: { id: { in: targetIds }, userId },
          data: { validTo: now, supersededById: created.id },
        })
        for (const tid of targetIds) {
          const idx = activeMemories.findIndex((m) => m.id === tid)
          if (idx >= 0) activeMemories.splice(idx, 1)
        }
        result.superseded += targetIds.length
      }

      activeMemories.push(toRecord(created))
      result.inserted += 1
    } catch (err) {
      console.error('[memory/store] commit failed for candidate:', err)
    }
  }

  return result
}

export async function deleteUserMemory(userId: string, memoryId: string): Promise<boolean> {
  try {
    const res = await prisma.agentMemory.deleteMany({
      where: { id: memoryId, userId },
    })
    return res.count > 0
  } catch (err) {
    console.error('[memory/store] deleteUserMemory failed:', err)
    return false
  }
}

export async function togglePinUserMemory(
  userId: string,
  memoryId: string,
  pinned: boolean,
): Promise<boolean> {
  try {
    const res = await prisma.agentMemory.updateMany({
      where: { id: memoryId, userId },
      data: { userPinned: pinned },
    })
    return res.count > 0
  } catch (err) {
    console.error('[memory/store] togglePinUserMemory failed:', err)
    return false
  }
}

export async function deleteAllUserMemories(userId: string): Promise<number> {
  try {
    const res = await prisma.agentMemory.deleteMany({ where: { userId } })
    return res.count
  } catch (err) {
    console.error('[memory/store] deleteAllUserMemories failed:', err)
    return 0
  }
}
