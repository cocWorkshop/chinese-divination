/**
 * Scoped Task Isolation Sub-Runner for heavy multi-reading synthesis.
 *
 * Runs multi-chart cross-analysis (e.g. BaZi compatibility, ZiWei + BaZi joint
 * reading, or multi-reading timeline synthesis) in an ephemeral isolated L0
 * window seeded ONLY with the task brief + read-only DB chart snapshots.
 *
 * Returns a typed compact handoff contract (~600 tokens) + `artifactRefs[]`
 * (reading IDs) so bulky intermediate chart JSON never pollutes the main
 * continuous XuanJi Agent conversation.
 */

import { randomUUID } from 'node:crypto'
import { jsonrepair } from 'jsonrepair'
import { completeLLM } from '@/lib/llm'
import type { PrismaClient } from '@prisma/client'
import { sliceReading } from './slicers'

export interface IsolatedTaskInput {
  userId: string
  lang: 'zh-TW' | 'en'
  taskBrief: string
  readingIds: string[]
  prisma: PrismaClient
}

export interface IsolatedTaskHandoff {
  taskId: string
  summary: string
  artifactRefs: string[]
  keyFindings: string[]
  conflicts: string[]
}

const ISOLATED_SYNTHESIS_PROMPT = `你是「玄機」的隔離分析子工作線程（Read-Only Isolated Worker）。
你只處理當前任務簡報與提供的唯讀命盤快照，**不與用戶直接對話，不寫入長期記憶**。

請將多份命盤的關鍵交叉訊號精煉為緊湊的結構化交接物件（嚴格 JSON，總字數控制在 500 字以內）：
{
  "summary": "2-3 句核心綜合結論",
  "keyFindings": ["具體發現 1（標明來自哪份 readingId）", "具體發現 2", "具體發現 3"],
  "conflicts": ["不同命盤或資訊間若存在分歧/張力，列於此；無則 []"]
}`

export function parseIsolatedHandoff(
  raw: string,
  taskId: string,
  artifactRefs: string[],
): IsolatedTaskHandoff {
  const cleaned = raw
    .replace(/^```(?:json)?\s*/im, '')
    .replace(/\s*```\s*$/m, '')
    .trim()

  let parsed: unknown = null
  try {
    parsed = JSON.parse(cleaned)
  } catch {
    const match = cleaned.match(/\{[\s\S]*\}/)
    if (match) {
      try {
        parsed = JSON.parse(match[0])
      } catch {
        try {
          parsed = JSON.parse(jsonrepair(match[0]))
        } catch {
          parsed = null
        }
      }
    }
  }

  if (!parsed || typeof parsed !== 'object') {
    return {
      taskId,
      summary: cleaned.slice(0, 900) || 'Analysis completed with no structured output.',
      artifactRefs,
      keyFindings: [],
      conflicts: [],
    }
  }

  const obj = parsed as Record<string, unknown>
  const arr = (v: unknown) =>
    Array.isArray(v)
      ? v
          .filter((x): x is string => typeof x === 'string' && x.trim().length > 0)
          .map((x) => x.trim().slice(0, 220))
          .slice(0, 8)
      : []

  return {
    taskId,
    summary:
      typeof obj.summary === 'string' && obj.summary.trim().length > 0
        ? obj.summary.trim().slice(0, 900)
        : 'Multi-reading synthesis complete.',
    artifactRefs,
    keyFindings: arr(obj.keyFindings),
    conflicts: arr(obj.conflicts),
  }
}

export async function runIsolatedAnalysisTask(
  input: IsolatedTaskInput,
): Promise<IsolatedTaskHandoff> {
  const taskId = `iso_${randomUUID().replace(/-/g, '').slice(0, 14)}`
  const uniqueIds = Array.from(new Set(input.readingIds)).slice(0, 4)

  const readings = await input.prisma.reading.findMany({
    where: {
      id: { in: uniqueIds },
      userId: input.userId,
      deletedAt: null,
    },
    select: {
      id: true,
      type: true,
      question: true,
      result: true,
      createdAt: true,
      targetType: true,
      familyMember: { select: { name: true, relation: true } },
    },
  })

  if (readings.length === 0) {
    return {
      taskId,
      summary:
        input.lang === 'en'
          ? 'No accessible readings were found for the requested IDs.'
          : '找不到可存取的對應命盤記錄。',
      artifactRefs: [],
      keyFindings: [],
      conflicts: [],
    }
  }

  const snapshots = readings.map((r) => {
    const sliced = sliceReading(r.type, r.id, r.createdAt.toISOString(), r.result)
    return {
      readingId: r.id,
      type: r.type,
      target:
        r.targetType === 'family' && r.familyMember
          ? `${r.familyMember.relation}(${r.familyMember.name})`
          : 'self',
      question: r.question,
      header: sliced.header,
      overview: sliced.overview,
    }
  })

  const userPayload = [
    `<task_brief language="${input.lang}">`,
    input.taskBrief.slice(0, 800),
    '</task_brief>',
    '<readonly_chart_snapshots>',
    JSON.stringify(snapshots).slice(0, 16_000),
    '</readonly_chart_snapshots>',
  ].join('\n')

  const llmRes = await completeLLM({
    endpoint: 'masterBackground',
    userId: input.userId,
    systemPrompt: ISOLATED_SYNTHESIS_PROMPT,
    messages: [{ role: 'user', content: userPayload }],
  })

  return parseIsolatedHandoff(
    llmRes.content ?? '',
    taskId,
    readings.map((r) => r.id),
  )
}
