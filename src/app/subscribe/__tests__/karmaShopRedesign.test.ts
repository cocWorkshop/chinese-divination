import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

describe('Karma Store (/subscribe) Minimalist Oriental Sanctuary Guard', () => {
  const src = readFileSync(resolve(process.cwd(), 'src/app/subscribe/page.tsx'), 'utf8')

  it('uses unified 機緣商店 title, compact horizontal header, and eliminates redundant back navigation & hardcoded dark mobile bar', () => {
    expect(src).toContain("T(lang, '機緣商店', 'Karma Store')")
    expect(src).not.toContain('結緣功德簿')
    expect(src).not.toContain('機緣積累')
    expect(src).not.toContain('前往占卜大廳')
    expect(src).not.toContain('返回占卜門戶')
    expect(src).not.toContain('bg-[#080c17]/95')
    expect(src).not.toContain('道友')
    expect(src).not.toContain('再返法席')
  })

  it('eliminates misleading 90% OFF / 特惠結緣 badges, cartoon PackEmblem SVGs, crooked red stamps, and neon orange gradients', () => {
    expect(src).not.toContain('PackEmblem')
    expect(src).not.toContain('stamp-vermillion')
    expect(src).not.toContain('靈修首選')
    expect(src).not.toContain('特惠結緣')
    expect(src).not.toContain('90% OFF')
    expect(src).not.toContain('from-amber-600 via-gold to-amber-500')

    // Honest discount gate: strikethrough only renders when originalPrice > price
    expect(src).toContain('const hasRealDiscount = pack.originalPrice > pack.price')
    // Dual-theme high-contrast primary CTA for popular pack
    expect(src).toContain('bg-[#261a0b] text-[#faf8f0] dark:bg-gold dark:text-[#191205]')
  })

  it('preserves real Stripe checkout and live /api/credits balance & cost integration', () => {
    expect(src).toContain("fetch('/api/credits')")
    expect(src).toContain("fetch('/api/stripe/checkout'")
    expect(src).toContain('CREDIT_PACKS')
  })

  it('integrates ShareEarnSection inside Karma Shop and removes the standalone Share for Karma menu button from Navbar', () => {
    const navbarSrc = readFileSync(resolve(process.cwd(), 'src/components/Navbar.tsx'), 'utf8')
    expect(src).toContain('<ShareEarnSection')
    expect(src).not.toContain('機緣永久留存')
    expect(src).not.toContain('安全結帳由 Stripe 提供')
    expect(navbarSrc).not.toContain('分享賺機緣')
    expect(navbarSrc).not.toContain('Share for Karma')
    expect(navbarSrc).not.toContain('handleShare')
  })
})
