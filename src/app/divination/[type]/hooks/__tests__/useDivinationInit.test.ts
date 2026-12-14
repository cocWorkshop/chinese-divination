import { describe, it, expect } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'

describe('useDivinationInit duplicate autofill toast & redundant fetch guard', () => {
  const src = fs.readFileSync(
    path.resolve(process.cwd(), 'src/app/divination/[type]/hooks/useDivinationInit.ts'),
    'utf8',
  )

  it('uses an effect cancellation flag, ref-based profileLoaded guard, and deduplicated toast ids', () => {
    expect(src).toContain('let cancelled = false')
    expect(src).toContain('if (cancelled || !data) return')
    expect(src).toContain('cancelled = true')
    expect(src).toContain('profileLoadedRef.current = true')
    expect(src).not.toContain('setProfileLoaded(true)')
    expect(src).toContain("{ id: 'profile-autofill' }")
    expect(src).toContain("id: 'daily-login-bonus'")
  })
})
