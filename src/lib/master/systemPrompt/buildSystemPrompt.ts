/**
 * XuanJi Agent system prompt composer — strict KV-Cache Zone A / B / C ordering.
 *
 * Strictly ordered from MOST STATIC (top) to MOST VOLATILE (bottom) to maximize
 * provider KV-cache prefix hits (>70%) across multi-turn lifelong Agent threads:
 *
 *   ─── Zone A: Frozen Prefix (KV-Cached across all users & turns) ───
 *     1. Core persona (divination-refs/master.md)
 *     2. Capability catalog (from tool registry)
 *     3. Skills catalog (from L3 procedural skills registry)
 *
 *   ─── Zone B: Semi-Static Per-User Thread State (Session-Cached) ───
 *     4. Personalized user style/realm block (UserPortrait + Growth)
 *     5. Persisted Compaction Checkpoint & Lossless Anchor Ledger
 *
 *   ─── Zone C: Dynamic Per-Turn Tail (Rebuilt Per Turn) ───
 *     6. Selectively Retrieved L2 Semantic Memories (Hybrid RAG, trust-tagged XML)
 *     7. Turn-type appendices (reflection / activation / templates — conditional)
 *     8. Authoritative Current Moment + 14-day pre-computed Calendar Table
 *     9. Optional on-screen reading snapshot or legacy session budget note
 */

import fs from 'fs'
import path from 'path'
import { loadMasterPersona } from './persona'
import { buildCapabilityCatalog } from './capabilityCatalog'
import { buildSkillsCatalog } from '../skills'
import { generateCalendarReferenceTable } from '@/lib/currentMoment'

export type TurnType = 'message' | 'reflection' | 'checkin'

export interface BuildMasterSystemPromptInput {
  lang: 'zh-TW' | 'en'
  currentDateTime: string
  /** Zone B: Compact style & realm personalization (from UserPortrait + Growth). */
  personalizedPrompt?: string | null
  /** Zone B: Persisted rolling compaction summary + lossless anchor ledger. */
  compactedAnchorBlock?: string | null
  /** Zone C: Selectively retrieved L2 bi-temporal memories formatted with trust XML tags. */
  retrievedMemoriesBlock?: string | null
  /** Turn type determines which conditional appendices are injected in Zone C. */
  turnType?: TurnType
  /** Whether this is the first substantive message (injects answer templates). */
  isFirstMessage?: boolean
  /** Legacy per-session turn budget (omitted in continuous Agent mode). */
  sessionBudget?: { turn: number; maxTurns: number }
}

/** Remaining turns at or below which the master is told to begin wrapping up. */
export function wrapUpThreshold(maxTurns: number): number {
  return Math.max(3, Math.min(8, Math.round(maxTurns * 0.1)))
}

export function buildSessionBudgetNote(budget: { turn: number; maxTurns: number }): string | null {
  const remaining = budget.maxTurns - budget.turn
  if (remaining > wrapUpThreshold(budget.maxTurns)) return null
  if (remaining <= 0) {
    return [
      '## Session budget — this is the LAST turn of this conversation',
      'Answer the user fully, then close naturally in the same reply: tie off the current topic in one line (reference what was just discussed). Do not ask a follow-up question.',
    ].join('\n')
  }
  return [
    `## Session budget — ${remaining} turn(s) left in this conversation`,
    'Steer toward a natural resting point: finish the current thread rather than opening new branches, and avoid offering multiple new topics. When the current topic reaches a resting point, close gracefully with a line tied to what was discussed. Do NOT mention turn counts or limits explicitly.',
  ].join('\n')
}

// Lazy-loaded appendix cache
const appendixCache = new Map<string, string>()
function loadAppendix(name: string): string {
  const cached = appendixCache.get(name)
  if (cached !== undefined) return cached
  try {
    const content = fs.readFileSync(
      path.join(process.cwd(), 'divination-refs', 'master-appendices', `${name}.md`),
      'utf-8',
    )
    appendixCache.set(name, content)
    return content
  } catch {
    return ''
  }
}

/**
 * Returns ONLY Zone A (frozen KV-cached prefix). Exported so tests and telemetry
 * can verify byte-for-byte prefix immutability across turns and users.
 */
export function buildFrozenZoneAPrefix(lang: 'zh-TW' | 'en'): string {
  const persona = loadMasterPersona()
  if (!persona || persona.trim().length === 0) {
    throw new Error('Master persona is empty — refusing to build system prompt without identity')
  }
  const catalog = buildCapabilityCatalog()
  const skills = buildSkillsCatalog(lang)
  return [persona, catalog, skills].join('\n\n---\n\n')
}

export function buildMasterSystemPrompt(input: BuildMasterSystemPromptInput): string {
  // ─── Zone A: Frozen Prefix (KV-Cached) ───
  const zoneA = buildFrozenZoneAPrefix(input.lang)

  // ─── Zone B: Semi-Static Per-User & Thread Anchor State ───
  const zoneBParts: string[] = []
  if (input.personalizedPrompt && input.personalizedPrompt.trim().length > 0) {
    zoneBParts.push(input.personalizedPrompt.trim())
  }
  if (input.compactedAnchorBlock && input.compactedAnchorBlock.trim().length > 0) {
    zoneBParts.push(input.compactedAnchorBlock.trim())
  }
  const zoneB = zoneBParts.length > 0 ? zoneBParts.join('\n\n---\n\n') : null

  // ─── Zone C: Dynamic Per-Turn Tail ───
  const zoneCParts: string[] = []

  if (input.retrievedMemoriesBlock && input.retrievedMemoriesBlock.trim().length > 0) {
    zoneCParts.push(input.retrievedMemoriesBlock.trim())
  }

  const turnType = input.turnType ?? 'message'
  if (turnType === 'reflection') {
    const a = loadAppendix('reflection')
    if (a) zoneCParts.push(a)
  } else if (turnType === 'checkin') {
    const a = loadAppendix('activation')
    if (a) zoneCParts.push(a)
  }
  if (input.isFirstMessage && turnType === 'message') {
    const a = loadAppendix('templates')
    if (a) zoneCParts.push(a)
  }

  zoneCParts.push(buildContextBlock(input))

  if (input.sessionBudget) {
    const budgetNote = buildSessionBudgetNote(input.sessionBudget)
    if (budgetNote) zoneCParts.push(budgetNote)
  }

  const zoneC = zoneCParts.filter(Boolean).join('\n\n---\n\n')

  return [zoneA, zoneB, zoneC].filter(Boolean).join('\n\n---\n\n')
}

function buildContextBlock(input: BuildMasterSystemPromptInput): string {
  const parsed = Date.parse(input.currentDateTime)
  const baseDate = !isNaN(parsed) ? new Date(parsed) : new Date()
  const calTable = generateCalendarReferenceTable(baseDate, 14, -480)

  return [
    '## Current moment — authoritative; anchor all time reasoning here',
    `- Now (現在): ${input.currentDateTime}`,
    `- Language: ${input.lang}`,
    'Resolve 今天／今年／本月、流年大運、年齡、應期、擇日 against the moment and pre-computed calendar table below — never against an assumed or training-cutoff date.',
    '',
    '### Calendar Reference Table (Next 14 Days)',
    calTable,
  ].join('\n')
}
