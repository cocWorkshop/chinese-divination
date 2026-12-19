/**
 * analyze_readings_isolated — executes multi-reading synthesis/compatibility
 * inside an isolated read-only sub-worker thread so raw multi-chart payloads
 * stay out of the main XuanJi working window, returning a compact typed handoff.
 */

import { z } from 'zod'
import { defineTool } from './_types'
import { ok } from './_errors'
import { runIsolatedAnalysisTask } from '../isolatedTask'

const InputSchema = z.object({
  taskBrief: z
    .string()
    .min(3)
    .max(600)
    .describe('Focused analytical objective (e.g. "合參兩份八字命盤的婚姻互補與流年衝突").'),
  readingIds: z
    .array(z.string().min(4).max(64))
    .min(2)
    .max(4)
    .describe('2 to 4 reading IDs to cross-analyze in isolation.'),
})

const OutputSchema = z.object({
  taskId: z.string(),
  summary: z.string(),
  artifactRefs: z.array(z.string()),
  keyFindings: z.array(z.string()),
  conflicts: z.array(z.string()),
})

export const analyzeReadingsIsolatedTool = defineTool<
  z.infer<typeof InputSchema>,
  z.infer<typeof OutputSchema>
>({
  name: 'analyze_readings_isolated',
  description:
    'Runs a heavy multi-chart cross-analysis (2-4 readings, such as BaZi + ZiWei joint synthesis or relationship compatibility) in an isolated read-only worker context and returns a concise structured handoff (`summary`, `keyFindings`, `conflicts`, `artifactRefs`). ' +
    'Prefer this over fetching multiple full charts sequentially when comparing 2+ readings so intermediate chart noise does not crowd out the main conversation.',
  inputSchema: InputSchema,
  outputSchema: OutputSchema,
  async handler(input, ctx) {
    const handoff = await runIsolatedAnalysisTask({
      userId: ctx.userId,
      lang: ctx.lang,
      taskBrief: input.taskBrief,
      readingIds: input.readingIds,
      prisma: ctx.prisma,
    })
    return ok(handoff)
  },
})
