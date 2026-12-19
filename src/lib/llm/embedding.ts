/**
 * Unified Embedding client backed by the user's configured OpenRouter subscription.
 *
 * - Reads `masterEmbeddingModelName` from AdminSetting (fallback: MASTER_EMBEDDING_MODEL env
 *   or `openai/text-embedding-3-small`), so switching between OpenAI, Gemini, or BGE-M3
 *   embeddings requires zero code edits.
 * - Never throws on transient provider failures: returns `null` so the hybrid retriever
 *   gracefully degrades to lexical + metadata + recency ranking.
 */

import { createOpenRouterClient } from './providers/openrouter'
import { resolveEmbeddingModel } from './settings'

export interface EmbeddingResult {
  vector: number[]
  model: string
}

const EMBEDDING_TIMEOUT_MS = 12_000

/** L2-normalizes a vector so dot product equals cosine similarity. */
export function normalizeVector(vec: readonly number[]): number[] {
  let normSq = 0
  for (let i = 0; i < vec.length; i++) {
    normSq += vec[i] * vec[i]
  }
  if (normSq <= 0) return []
  const invNorm = 1 / Math.sqrt(normSq)
  return vec.map((v) => v * invNorm)
}

/** Exact cosine similarity in [-1, 1] between two dense vectors; 0 if incompatible. */
export function cosineSimilarity(a: readonly number[], b: readonly number[]): number {
  if (a.length === 0 || a.length !== b.length) return 0
  let dot = 0
  let normA = 0
  let normB = 0
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i]
    normA += a[i] * a[i]
    normB += b[i] * b[i]
  }
  if (normA <= 0 || normB <= 0) return 0
  return dot / (Math.sqrt(normA) * Math.sqrt(normB))
}

/**
 * Generates an L2-normalized embedding for `text` using the admin-configured
 * OpenRouter embedding model. Best-effort: returns `null` when API key is missing
 * or provider fails.
 */
export async function embedText(
  text: string,
  opts: { modelOverride?: string; timeoutMs?: number } = {},
): Promise<EmbeddingResult | null> {
  const cleaned = text.trim()
  if (!cleaned || !process.env.OPENROUTER_API_KEY) return null

  try {
    const model = opts.modelOverride ?? (await resolveEmbeddingModel())
    if (!model || model === 'disabled' || model === 'none') return null

    const client = createOpenRouterClient({
      endpoint: 'masterBackground',
      timeoutMs: opts.timeoutMs ?? EMBEDDING_TIMEOUT_MS,
    })

    const res = await client.embeddings.create({
      model,
      input: cleaned.slice(0, 4000),
    })

    const raw = res.data?.[0]?.embedding
    if (!Array.isArray(raw) || raw.length === 0) return null
    return {
      vector: normalizeVector(raw),
      model,
    }
  } catch (err) {
    console.warn('[llm/embedding] embedText failed (falling back to lexical):', err)
    return null
  }
}
