import crypto from 'crypto'
import { prisma } from '@/lib/prisma'

export const MAX_ACTIVE_SHARE_LINKS = 10

/**
 * Returns the user's latest active (unclaimed) ShareLink code, creating a fresh
 * one if none exists. Keeps unclaimed links bounded at MAX_ACTIVE_SHARE_LINKS
 * by auto-pruning the oldest unclaimed rows.
 *
 * Safe to invoke from public reading views using only `reading.userId` —
 * returns strictly the random opaque referral code (zero PII).
 */
export async function getOrCreateActiveShareCode(userId: string): Promise<string> {
  const existing = await prisma.shareLink.findFirst({
    where: { userId, used: false },
    orderBy: { createdAt: 'desc' },
    select: { code: true },
  })
  if (existing) return existing.code

  const activeCount = await prisma.shareLink.count({
    where: { userId, used: false },
  })
  if (activeCount >= MAX_ACTIVE_SHARE_LINKS) {
    const pruneCount = activeCount - MAX_ACTIVE_SHARE_LINKS + 1
    const oldest = await prisma.shareLink.findMany({
      where: { userId, used: false },
      orderBy: { createdAt: 'asc' },
      take: pruneCount,
      select: { id: true },
    })
    if (oldest.length > 0) {
      await prisma.shareLink.deleteMany({
        where: { id: { in: oldest.map((l) => l.id) } },
      })
    }
  }

  const code = crypto.randomBytes(8).toString('hex')
  await prisma.shareLink.create({
    data: { userId, code },
  })
  return code
}
