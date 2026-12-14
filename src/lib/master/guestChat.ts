/**
 * Stateless guest Master chat helpers for the homepage consultation dialog.
 *
 * Strictly zero-persistence:
 *   - No MasterSession / MasterChatMessage DB rows
 *   - No UserPortrait extraction or profile updates
 *   - No tool calls or credit deductions
 *   - Enforces turn budget (GUEST_MAX_TURNS) and input bounds per request
 */

import { loadMasterPersona } from './systemPrompt/persona'
import { generateCalendarReferenceTable } from '@/lib/currentMoment'
import type { Message } from '@/lib/llm'
import {
  GUEST_MAX_TURNS,
  GUEST_MAX_USER_CHARS,
  GUEST_MAX_ASSISTANT_CHARS,
  GUEST_IP_RATE_LIMIT_MAX,
  GUEST_IP_RATE_LIMIT_WINDOW_MS,
} from './guestChatConfig'

export {
  GUEST_MAX_TURNS,
  GUEST_MAX_USER_CHARS,
  GUEST_MAX_ASSISTANT_CHARS,
  GUEST_IP_RATE_LIMIT_MAX,
  GUEST_IP_RATE_LIMIT_WINDOW_MS,
}

export interface GuestChatMessage {
  role: 'user' | 'assistant'
  content: string
}

export type GuestValidationResult =
  | {
      ok: true
      messages: Message[]
      userTurns: number
    }
  | {
      ok: false
      status: number
      code: string
      error: string
    }

/**
 * Validates and normalizes client-supplied stateless chat history.
 * Only `'user'` and `'assistant'` roles are accepted; any forged `'system'` or
 * `'tool'` role entries are dropped. Enforces `GUEST_MAX_TURNS`.
 */
export function validateAndNormalizeGuestMessages(raw: unknown): GuestValidationResult {
  if (!Array.isArray(raw) || raw.length === 0) {
    return {
      ok: false,
      status: 400,
      code: 'INVALID_MESSAGES',
      error: 'Messages array is required',
    }
  }

  const normalized: GuestChatMessage[] = []
  for (const entry of raw) {
    if (!entry || typeof entry !== 'object') continue
    const role = (entry as Record<string, unknown>).role
    const content = (entry as Record<string, unknown>).content
    if (role !== 'user' && role !== 'assistant') continue
    if (typeof content !== 'string') continue
    const trimmed = content.trim()
    if (!trimmed) continue
    const limit = role === 'user' ? GUEST_MAX_USER_CHARS : GUEST_MAX_ASSISTANT_CHARS
    normalized.push({
      role,
      content: trimmed.length > limit ? trimmed.slice(0, limit) : trimmed,
    })
  }

  if (normalized.length === 0 || normalized[normalized.length - 1].role !== 'user') {
    return {
      ok: false,
      status: 400,
      code: 'MISSING_USER_MESSAGE',
      error: 'The final message must be a non-empty user message',
    }
  }

  const userTurns = normalized.filter((m) => m.role === 'user').length
  if (userTurns > GUEST_MAX_TURNS) {
    return {
      ok: false,
      status: 429,
      code: 'GUEST_TURN_LIMIT_REACHED',
      error: 'Guest turn limit reached',
    }
  }

  // Keep bounded history (at most GUEST_MAX_TURNS * 2 + 2 entries to allow greeting + all turns)
  const bounded = normalized.slice(-(GUEST_MAX_TURNS * 2 + 2))
  return {
    ok: true,
    messages: bounded.map((m) => ({ role: m.role, content: m.content })),
    userTurns,
  }
}

export interface BuildGuestSystemPromptInput {
  lang: 'zh-TW' | 'en'
  currentDateTime: string
  turn: number
}

/**
 * Builds a lean, tool-free system prompt anchored to `divination-refs/master.md`
 * for unauthenticated homepage visitors.
 */
export function buildGuestMasterSystemPrompt(input: BuildGuestSystemPromptInput): string {
  const persona = loadMasterPersona()
  if (!persona || persona.trim().length === 0) {
    throw new Error('Master persona is empty — refusing to build guest prompt without identity')
  }

  const parsed = Date.parse(input.currentDateTime)
  const baseDate = !isNaN(parsed) ? new Date(parsed) : new Date()
  const calTable = generateCalendarReferenceTable(baseDate, 14, -480)

  const remaining = GUEST_MAX_TURNS - input.turn
  let turnNote = ''
  if (remaining <= 0) {
    turnNote = [
      '## Guest Session Budget — FINAL TURN',
      'Answer the visitor fully and warmly, then close naturally in one sentence mentioning they can register or sign in to continue with full chart readings and persistent memory. Do NOT ask a follow-up question.',
    ].join('\n')
  } else if (remaining === 1) {
    turnNote = [
      '## Guest Session Budget — 1 turn remaining',
      'Begin steering toward a calm, natural resting point without mentioning turn counts explicitly.',
    ].join('\n')
  }

  const guestAppendix = [
    '## Homepage Guest Mode (Stateless, No Tools, Zero Persistence)',
    '- The visitor is conversing with you directly on the homepage without signing in.',
    '- Address the user naturally as 「你」 or 「朋友」 ("friend") — NEVER call them 「道友」.',
    '- NO tools are available in this mode. Never attempt or mention calling `get_user_profile`, `list_readings`, `get_reading`, `prefill_divination_form`, or any internal tool.',
    '- ZERO data is persisted: do NOT claim you will remember them next time or save their profile or chat history, and do NOT lecture them about temporary rooms or privacy disclaimers.',
    '- Keep replies plain, grounded, and conversational using the `[NEXT]` bubble marker (1–3 short sentences per bubble, 2–3 bubbles max).',
    '- Give authentic, helpful guidance right away. When a question genuinely needs a full calculated natal chart (八字 / 紫微斗數 / 六爻 / 奇門 / 風水), share practical framing first and naturally invite them to use the portals above or sign in for full chart calculation.',
    '- Always reply in the visitor language specified below.',
  ].join('\n')

  const contextBlock = [
    '## Current moment — authoritative; anchor all time reasoning here',
    `- Now (現在): ${input.currentDateTime}`,
    `- Language: ${input.lang}`,
    '',
    '### Calendar Reference Table (Next 14 Days)',
    calTable,
  ].join('\n')

  return [persona, guestAppendix, contextBlock, turnNote].filter(Boolean).join('\n\n---\n\n')
}
