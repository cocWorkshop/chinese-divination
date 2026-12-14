export const dynamic = 'force-dynamic'
export const maxDuration = 120

import { NextRequest } from 'next/server'
import { streamLLM } from '@/lib/llm'
import { BubbleStreamer } from '@/lib/master/bubbleStream'
import {
  GUEST_IP_RATE_LIMIT_MAX,
  GUEST_IP_RATE_LIMIT_WINDOW_MS,
  GUEST_MAX_TURNS,
  buildGuestMasterSystemPrompt,
  validateAndNormalizeGuestMessages,
} from '@/lib/master/guestChat'
import { describeMoment } from '@/lib/currentMoment'
import { getClientIp } from '@/lib/clientIp'
import { rateLimit } from '@/lib/rateLimiter'
import { sseResponse } from '@/lib/sse'
import { createRequestLogger } from '@/lib/logger'
import { T, langKey } from '@/lib/i18n'

/**
 * POST /api/master/guest — Stateless homepage Master consultation endpoint.
 *
 * Designed specifically for temporary unauthenticated visitors on `/`:
 *   - Enforces IP rate limit + per-conversation turn cap (GUEST_MAX_TURNS = 8)
 *   - Uses unified `streamLLM` (`endpoint: 'master'`) with tool-free guest prompt
 *   - Splits `[NEXT]` markers into paced chat bubbles over SSE
 *   - Persists NOTHING: zero Prisma calls, zero MasterChatMessage rows, zero UserPortrait writes
 */
export async function POST(req: NextRequest) {
  const log = createRequestLogger('master-guest')

  try {
    const ip = getClientIp(req) || 'unknown'
    if (!rateLimit(`master-guest:${ip}`, GUEST_IP_RATE_LIMIT_MAX, GUEST_IP_RATE_LIMIT_WINDOW_MS)) {
      return Response.json(
        { error: 'Too many requests. Please try again shortly.', code: 'RATE_LIMITED' },
        { status: 429 },
      )
    }

    let body: Record<string, unknown>
    try {
      body = (await req.json()) as Record<string, unknown>
    } catch {
      return Response.json({ error: 'Invalid JSON body', code: 'INVALID_JSON' }, { status: 400 })
    }

    const lang = langKey(typeof body.lang === 'string' ? body.lang : 'zh-TW')
    const validated = validateAndNormalizeGuestMessages(body.messages)
    if (!validated.ok) {
      return Response.json(
        {
          error: validated.error,
          code: validated.code,
          maxTurns: GUEST_MAX_TURNS,
        },
        { status: validated.status },
      )
    }

    const rawTz = typeof body.tzOffsetMin === 'number' && Number.isFinite(body.tzOffsetMin)
      ? Math.max(-720, Math.min(840, Math.round(body.tzOffsetMin)))
      : -480
    const { messages, userTurns } = validated
    const systemPrompt = buildGuestMasterSystemPrompt({
      lang,
      currentDateTime: describeMoment(new Date(), rawTz).line,
      turn: userTurns,
    })

    return sseResponse(async (sse) => {
      const heartbeat = setInterval(() => sse.heartbeat(), 15_000)
      try {
        const streamer = new BubbleStreamer()
        const onContent = (text: string) => {
          if (text) sse.send({ type: 'content', content: text })
        }
        const onBreak = () => {
          sse.send({ type: 'bubble_break' })
        }

        for await (const chunk of streamLLM({
          endpoint: 'master',
          systemPrompt,
          messages,
          userId: null,
          maxTokens: 850,
          signal: req.signal,
        })) {
          if (chunk.type === 'content' && chunk.text) {
            streamer.push(chunk.text, onContent, onBreak)
          }
        }
        streamer.flush(onContent)

        sse.send({
          type: 'done',
          turnsUsed: userTurns,
          turnsRemaining: Math.max(0, GUEST_MAX_TURNS - userTurns),
          maxTurns: GUEST_MAX_TURNS,
        })
      } catch (err) {
        if (req.signal.aborted) return
        log.error({ err }, 'Guest master stream failed')
        sse.send({
          type: 'error',
          message: T(
            lang,
            '玄機大師暫時未能回應，請稍後再試。',
            'Master Xuanji is momentarily unavailable. Please try again.',
          ),
        })
      } finally {
        clearInterval(heartbeat)
        sse.close()
      }
    })
  } catch (err) {
    log.error({ err }, 'Guest master route error')
    return Response.json({ error: 'Internal server error', code: 'INTERNAL_ERROR' }, { status: 500 })
  }
}
