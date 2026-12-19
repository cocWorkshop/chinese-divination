/**
 * recall_past_context — fetches exact verbatim conversation turns around a
 * `provenanceMessageId` from the append-only L1 episodic log (`MasterChatMessage`).
 *
 * Keeps normal turns lightweight while allowing lossless verbatim verification
 * whenever a compacted summary or L2 memory needs exact historical wording.
 */

import { z } from 'zod'
import { defineTool } from './_types'
import { notFound, ok } from './_errors'
import { loadContextAroundMessage } from '../chatMessageStore'

const InputSchema = z.object({
  messageId: z
    .string()
    .min(1)
    .max(80)
    .describe('The exact provenanceMessageId returned by `search_memory` or retrieved memories.'),
  radius: z
    .number()
    .int()
    .min(1)
    .max(6)
    .optional()
    .describe('Number of messages before and after the target message to include (default 3).'),
})

const OutputSchema = z.object({
  turns: z.array(
    z.object({
      id: z.string(),
      role: z.string(),
      content: z.string(),
      createdAt: z.string(),
    }),
  ),
})

export const recallPastContextTool = defineTool<
  z.infer<typeof InputSchema>,
  z.infer<typeof OutputSchema>
>({
  name: 'recall_past_context',
  description:
    'Retrieves exact verbatim turns surrounding a historical `provenanceMessageId` from the user’s episodic conversation log. ' +
    'Use this only when exact past wording matters and a compacted summary or L2 memory note is not detailed enough.',
  inputSchema: InputSchema,
  outputSchema: OutputSchema,
  async handler(input, ctx) {
    const rows = await loadContextAroundMessage(ctx.userId, input.messageId, input.radius ?? 3)
    if (rows.length === 0) {
      return notFound('Historical message not found for this user')
    }
    return ok({
      turns: rows
        .filter((r) => r.role === 'user' || r.role === 'assistant')
        .map((r) => ({
          id: r.id,
          role: r.role,
          content: (r.content ?? '').slice(0, 1200),
          createdAt: r.createdAt.toISOString(),
        })),
    })
  },
})
