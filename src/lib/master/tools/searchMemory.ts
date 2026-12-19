/**
 * search_memory — on-demand hybrid search across the user's structured L2
 * bi-temporal semantic memories (active by default, or including superseded
 * historical entries when asked about past changes).
 */

import { z } from 'zod'
import { defineTool } from './_types'
import { ok } from './_errors'
import { retrieveRelevantMemories } from '../memory'

const InputSchema = z.object({
  query: z
    .string()
    .min(1)
    .max(300)
    .describe('Natural-language query or keywords (e.g. "換工作", "搬家", "感情偏好")'),
  includeHistorical: z
    .boolean()
    .optional()
    .describe('Set true only when the user explicitly asks about past/changed history ("我之前說過什麼").'),
  limit: z
    .number()
    .int()
    .min(1)
    .max(12)
    .optional()
    .describe('Max number of memory items to return (default 6).'),
})

const MemoryItemSchema = z.object({
  id: z.string(),
  category: z.string(),
  subject: z.string(),
  predicate: z.string(),
  content: z.string(),
  trustLevel: z.string(),
  validFrom: z.string(),
  validTo: z.string().nullable(),
  provenanceMessageId: z.string().nullable(),
  score: z.number(),
})

const OutputSchema = z.object({
  memories: z.array(MemoryItemSchema),
  note: z.string(),
})

export const searchMemoryTool = defineTool<z.infer<typeof InputSchema>, z.infer<typeof OutputSchema>>({
  name: 'search_memory',
  description:
    'Searches the user’s long-term structured L2 memories (facts, preferences, constraints, ongoing matters, reading conclusions, and negative_fact tombstones) using hybrid semantic + lexical retrieval. ' +
    'Use this when the user refers to an earlier discussion, past decision, or asks whether you remember something not in recent turns. ' +
    'Set `includeHistorical: true` when inspecting superseded historical entries.',
  inputSchema: InputSchema,
  outputSchema: OutputSchema,
  async handler(input, ctx) {
    const user = await ctx.prisma.user.findUnique({
      where: { id: ctx.userId },
      select: { portraitEnabled: true },
    })
    if (user?.portraitEnabled === false) {
      return ok({
        memories: [],
        note: 'Memory retrieval is currently paused by the user.',
      })
    }

    const hits = await retrieveRelevantMemories(ctx.userId, input.query, {
      topK: input.limit ?? 6,
      includeHistorical: input.includeHistorical ?? false,
    })

    return ok({
      memories: hits.map((h) => ({
        id: h.record.id,
        category: h.record.category,
        subject: h.record.subject,
        predicate: h.record.predicate,
        content: h.record.content,
        trustLevel: h.record.trustLevel,
        validFrom: h.record.validFrom.toISOString(),
        validTo: h.record.validTo ? h.record.validTo.toISOString() : null,
        provenanceMessageId: h.record.provenanceMessageId,
        score: Number(h.score.toFixed(3)),
      })),
      note:
        hits.length === 0
          ? 'No matching long-term memories found. Rely on current user input or live DB tools.'
          : 'Current user statements and live DB tools always take precedence over stored memories.',
    })
  },
})
