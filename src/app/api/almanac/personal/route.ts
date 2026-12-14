export const dynamic = 'force-dynamic'

import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { calculatePersonalDailyAlmanac } from '@/lib/personalDailyAlmanac'

/**
 * GET /api/almanac/personal?tzOffsetMin=-480
 *
 * Strictly read-only, authenticated endpoint returning the logged-in user's
 * personalized Ziping daily alignment (個人流日喜忌) computed deterministically
 * from their stored birth profile and today's calendar day in their timezone.
 */
export async function GET(req: NextRequest) {
  const session = await auth()
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: {
      birthDate: true,
      birthTime: true,
      exactTime: true,
      birthPlace: true,
      gender: true,
      timeMode: true,
      calendarType: true,
      birthLng: true,
      birthLat: true,
    },
  })

  if (!user?.birthDate) {
    return NextResponse.json({ hasProfile: false, personal: null })
  }

  // Respect visitor's local date when tzOffsetMin (Date#getTimezoneOffset) is provided
  const rawTz = req.nextUrl.searchParams.get('tzOffsetMin')
  const parsedTz = rawTz !== null ? Number(rawTz) : NaN
  const now = new Date()
  let targetDate = now
  if (Number.isFinite(parsedTz) && parsedTz >= -840 && parsedTz <= 840) {
    // Shift UTC ms by -tzOffsetMin so getUTCFullYear/Month/Date reflects visitor's local calendar day
    const shifted = new Date(now.getTime() - parsedTz * 60_000)
    targetDate = new Date(
      shifted.getUTCFullYear(),
      shifted.getUTCMonth(),
      shifted.getUTCDate(),
      12,
      0,
      0,
    )
  }

  const personal = calculatePersonalDailyAlmanac(user, targetDate)
  if (!personal) {
    return NextResponse.json({ hasProfile: false, personal: null })
  }

  return NextResponse.json({ hasProfile: true, personal })
}
