export const dynamic = 'force-dynamic'

import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { auth } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { completeLLM } from '@/lib/llm'
import { rateLimit } from '@/lib/rateLimiter'
import {
  buildBaziAnnualFortunePrompt,
  buildZiweiAnnualFortunePrompt,
} from '@/lib/divination/annualFortunePrompts'
import { extractAnnualFortuneArray } from '@/lib/divination/annualFortuneParser'
import type { AnnualFortuneYear } from '@/types/divination'
import { isDaYunUnlocked } from '@/lib/baziCalculator'

const requestSchema = z.object({
  type: z.enum(['bazi', 'ziwei']),
  decadeIndex: z.number().int().min(0).max(20),
  decadeInfo: z.object({
    startYear: z.number(),
    endYear: z.number(),
    startAge: z.number(),
    endAge: z.number(),
    stem: z.string().optional(),
    branch: z.string().optional(),
    nayin: z.string().optional(),
    palace: z.string().optional(),
    theme: z.string().optional(),
    siHuaOverlay: z.string().optional(),
  }),
  lang: z.string().default('zh'),
  force: z.boolean().optional(),
})

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth()
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  if (!rateLimit(`annual-fortune:${session.user.id}`, 10, 60 * 1000)) {
    return NextResponse.json({ error: 'Too many requests. Please try again later.' }, { status: 429 })
  }

  const { id } = await params
  const body = await req.json().catch(() => null)
  const parsedBody = requestSchema.safeParse(body)
  if (!parsedBody.success) {
    return NextResponse.json({ error: 'Invalid parameters', details: parsedBody.error.format() }, { status: 400 })
  }

  const { type, decadeIndex, decadeInfo, lang, force } = parsedBody.data

  const reading = await prisma.reading.findFirst({
    where: { id, userId: session.user.id, deletedAt: null },
  })

  if (!reading) {
    return NextResponse.json({ error: 'Reading not found' }, { status: 404 })
  }

  let readingData: Record<string, unknown>
  try {
    readingData = JSON.parse(reading.result)
  } catch {
    return NextResponse.json({ error: 'Corrupt reading data' }, { status: 500 })
  }

  const decadeKey = `decade_${decadeIndex}`

  // Check if already cached in reading.result (bypass when caller explicitly requests re-channel via force=true)
  const existingFortunesMap = (readingData.detailedAnnualFortunes || {}) as Record<string, AnnualFortuneYear[]>
  if (!force && Array.isArray(existingFortunesMap[decadeKey]) && existingFortunesMap[decadeKey].length > 0) {
    return NextResponse.json({
      success: true,
      decadeKey,
      fortunes: existingFortunesMap[decadeKey],
      cached: true,
    })
  }

  // AUD-02 / ISS-02: Server-side gating. Decade must be unlocked (first 3 decades free, >=3 requires credit unlock).
  const currentUnlocked = (readingData.unlockedDecades as number[]) || []
  if (!isDaYunUnlocked(decadeIndex, currentUnlocked)) {
    return NextResponse.json(
      {
        error: 'PAYMENT_REQUIRED',
        message: 'This decade annual fortune is locked. Please unlock it with credits first.',
        decadeIndex,
      },
      { status: 402 }
    )
  }

  // Build prompt according to divination type
  let systemPrompt = ''
  let userPrompt = ''
  let expectedYearCount = 10

  if (type === 'bazi') {
    const rawLiuNian = (Array.isArray(readingData.liuNian) ? readingData.liuNian : []) as {
      year: number; age: number; stem: string; branch: string; tenGod?: string; nayin?: string; isLucky?: boolean | null
    }[]

    const decadeYears = rawLiuNian.filter(ln => ln.year >= decadeInfo.startYear && ln.year <= decadeInfo.endYear)
    // Fallback if filter returned empty (e.g. slight mismatch)
    const effectiveYears = decadeYears.length > 0
      ? decadeYears
      : Array.from({ length: 10 }, (_, i) => ({
          year: decadeInfo.startYear + i,
          age: decadeInfo.startAge + i,
          stem: '',
          branch: '',
          tenGod: '',
        }))

    const prompts = buildBaziAnnualFortunePrompt({
      pillars: readingData.pillars as any,
      dayMaster: readingData.dayMaster as any,
      luckyElements: readingData.luckyElements as string[],
      avoidElements: readingData.avoidElements as string[],
      formation: readingData.formation as any,
      decadeInfo: {
        decadeIndex,
        ...decadeInfo,
      },
      decadeYears: effectiveYears,
      lang,
    })
    systemPrompt = prompts.systemPrompt
    userPrompt = prompts.userPrompt
    expectedYearCount = effectiveYears.length
  } else {
    // Ziwei
    const rawLiuNian = (Array.isArray(readingData.liuNian) ? readingData.liuNian : []) as {
      year: number; age: number; earthlyBranch?: string; yearlyMutagen?: string[]; huaLuPalace?: string; huaJiPalace?: string; isLucky?: boolean | null
    }[]

    const decadeYears = rawLiuNian.filter(ln => ln.year >= decadeInfo.startYear && ln.year <= decadeInfo.endYear)
    const effectiveYears = decadeYears.length > 0
      ? decadeYears
      : Array.from({ length: 10 }, (_, i) => ({
          year: decadeInfo.startYear + i,
          age: decadeInfo.startAge + i,
          earthlyBranch: '',
        }))

    const ziweiChart = (readingData.ziweiChart || {}) as Record<string, unknown>
    const prompts = buildZiweiAnnualFortunePrompt({
      chartInfo: ziweiChart as any,
      formation: readingData.formation as any,
      palaces: (readingData.palaces || ziweiChart.palaces) as any,
      decadeInfo: {
        decadeIndex,
        ...decadeInfo,
      },
      decadeYears: effectiveYears,
      lang,
    })
    systemPrompt = prompts.systemPrompt
    userPrompt = prompts.userPrompt
    expectedYearCount = effectiveYears.length
  }

  try {
    // Annual fortune generation operates on pre-computed deterministic chart & 10-year tables.
    // Using 'low' reasoning keeps chain-of-thought compact so it never starves the JSON output
    // token budget (previously 'high' reasoning on DeepSeek could eat all 18,000 tokens -> empty content).
    const firstRes = await completeLLM({
      endpoint: 'divination',
      reasoningEffort: 'low',
      responseFormat: { type: 'json_object' },
      systemPrompt,
      messages: [{ role: 'user', content: userPrompt }],
    })

    const minCompleteCount = Math.max(1, Math.min(expectedYearCount, 8))
    let fortunes = extractAnnualFortuneArray(firstRes.content || '')

    // If the model still exhausted its token budget or emitted incomplete/unparseable JSON, retry ONCE
    // with reasoning disabled so the full token budget goes directly into all 10 years of JSON output.
    if (!fortunes || fortunes.length < minCompleteCount) {
      console.warn(
        `[annual-fortune] initial parse incomplete (type=${type} readingId=${id} decade=${decadeIndex} parsed=${fortunes?.length || 0}/${expectedYearCount} contentLen=${(firstRes.content || '').length}) — retrying with reasoningEffort=off`,
      )
      const retryRes = await completeLLM({
        endpoint: 'divination',
        reasoningEffort: 'off',
        responseFormat: { type: 'json_object' },
        systemPrompt,
        messages: [{ role: 'user', content: userPrompt }],
      })
      const retryFortunes = extractAnnualFortuneArray(retryRes.content || '')
      if (retryFortunes && retryFortunes.length > (fortunes?.length || 0)) {
        fortunes = retryFortunes
      }
    }

    if (!fortunes || fortunes.length === 0) {
      return NextResponse.json({ error: 'Failed to parse annual fortunes from model output' }, { status: 502 })
    }

    // Persist to database
    const updatedMap = {
      ...existingFortunesMap,
      [decadeKey]: fortunes,
    }
    readingData.detailedAnnualFortunes = updatedMap

    await prisma.reading.update({
      where: { id },
      data: { result: JSON.stringify(readingData) },
    })

    return NextResponse.json({
      success: true,
      decadeKey,
      fortunes,
      cached: false,
    })
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err)
    return NextResponse.json({ error: 'AI generation failed', message }, { status: 500 })
  }
}
