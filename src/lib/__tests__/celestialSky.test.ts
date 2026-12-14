import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import {
  BIG_DIPPER,
  CELESTIAL_DRIFT_DEG_PER_SEC,
  ECLIPTIC_MANSIONS,
  ECLIPTIC_OBLIQUITY_DEG,
  computeMeteorCooldownMs,
  createMeteorSpec,
  evaluateMeteorEnvelope,
  generateFieldStars,
  getCurrentSolarLongitudeDeg,
  projectEclipticPoint,
} from '../celestialSky'

describe('Ancient Chinese Astronomy Celestial Sky Engine', () => {
  it('uses serene 0.08 deg/s celestial rotation and authentic 23.44° ecliptic obliquity', () => {
    expect(CELESTIAL_DRIFT_DEG_PER_SEC).toBe(0.08)
    expect(ECLIPTIC_OBLIQUITY_DEG).toBeCloseTo(23.44, 2)
  })

  it('defines authentic Big Dipper (7 stars) and Four-Symbol 28-Mansion asterisms with valid edges', () => {
    expect(BIG_DIPPER.stars).toHaveLength(7)
    for (const [u, v] of BIG_DIPPER.edges) {
      expect(u).toBeGreaterThanOrEqual(0)
      expect(u).toBeLessThan(BIG_DIPPER.stars.length)
      expect(v).toBeGreaterThanOrEqual(0)
      expect(v).toBeLessThan(BIG_DIPPER.stars.length)
    }

    const quadrants = new Set(ECLIPTIC_MANSIONS.map(m => m.quadrant))
    expect(quadrants).toEqual(new Set(['青龍', '玄武', '白虎', '朱雀']))
    for (const mansion of ECLIPTIC_MANSIONS) {
      expect(mansion.stars.length).toBeGreaterThanOrEqual(2)
      for (const [u, v] of mansion.edges) {
        expect(u).toBeGreaterThanOrEqual(0)
        expect(u).toBeLessThan(mansion.stars.length)
        expect(v).toBeGreaterThanOrEqual(0)
        expect(v).toBeLessThan(mansion.stars.length)
      }
    }
  })

  it('computes real solar ecliptic longitude in [0, 360) anchored near Vernal Equinox', () => {
    const vernal = getCurrentSolarLongitudeDeg(new Date(2026, 2, 22)) // Mar 22 -> within 5° of 0°/360°
    expect(vernal).toBeGreaterThanOrEqual(0)
    expect(vernal).toBeLessThan(360)
    expect(Math.min(vernal, 360 - vernal)).toBeLessThan(5)

    const solstice = getCurrentSolarLongitudeDeg(new Date(2026, 5, 21)) // Jun 21 -> ~90°
    expect(solstice).toBeGreaterThan(85)
    expect(solstice).toBeLessThan(95)
  })

  it('moves ecliptic projections smoothly as celestial angle advances', () => {
    const p1 = projectEclipticPoint(68, -4.5, 0, 800, 220, 1440, 1440, 900)
    const p2 = projectEclipticPoint(68, -4.5, 15, 800, 220, 1440, 1440, 900)
    expect(Math.hypot(p2.x - p1.x, p2.y - p1.y)).toBeGreaterThan(20)
  })

  it('generates deterministic co-rotating field stars across magnitude tiers', () => {
    const a = generateFieldStars(120)
    const b = generateFieldStars(120)
    expect(a).toEqual(b)
    expect(a.some(s => s.crossGlint)).toBe(true)
    expect(a.some(s => s.isPearl)).toBe(true)
  })

  it('produces genuinely diverse meteor archetypes (micro vs classic vs bolide)', () => {
    const fixedRng = () => 0.4
    const micro = createMeteorSpec('micro', 1440, 900, fixedRng)
    const classic = createMeteorSpec('classic', 1440, 900, fixedRng)
    const bolide = createMeteorSpec('bolide', 1440, 900, fixedRng)

    // Micro is faster, shorter, thinner, fainter, zero sparks
    expect(micro.speed).toBeGreaterThan(classic.speed)
    expect(classic.speed).toBeGreaterThan(bolide.speed)
    expect(bolide.maxDist).toBeGreaterThan(micro.maxDist)
    expect(bolide.peakAlpha).toBeGreaterThan(micro.peakAlpha)
    expect(bolide.sparkChance).toBeGreaterThan(classic.sparkChance)
    expect(micro.sparkChance).toBe(0)

    // Never produces green/jade meteors in either light or dark theme
    for (const kind of ['micro', 'classic', 'bolide'] as const) {
      for (let i = 0; i < 30; i++) {
        const m = createMeteorSpec(kind, 1440, 900, () => i / 30)
        expect(['gold', 'pearl', 'ember']).toContain(m.tint)
      }
    }
  })

  it('shortens meteor cooldown proportionally as user interaction activity rises', () => {
    const idleDelay = computeMeteorCooldownMs(0, () => 0.5)
    const moderateDelay = computeMeteorCooldownMs(3, () => 0.5)
    const activeDelay = computeMeteorCooldownMs(7, () => 0.5)

    expect(idleDelay).toBeGreaterThan(moderateDelay)
    expect(moderateDelay).toBeGreaterThan(activeDelay)
    expect(activeDelay).toBeGreaterThanOrEqual(900)
  })

  it('evaluates smooth fade-in -> flare -> fade-out brightness envelope', () => {
    expect(evaluateMeteorEnvelope(0, 0.65, 0.5)).toBe(0)
    expect(evaluateMeteorEnvelope(1, 0.65, 0.5)).toBe(0)
    const early = evaluateMeteorEnvelope(0.08, 0.65, 0.5)
    const flare = evaluateMeteorEnvelope(0.65, 0.65, 0.5)
    const late = evaluateMeteorEnvelope(0.95, 0.65, 0.5)
    expect(early).toBeGreaterThan(0.4)
    expect(flare).toBeGreaterThan(early)
    expect(late).toBeLessThan(0.2)
  })
})

describe('Dual-Theme Design Spec & Global StarField Lock', () => {
  it('enforces Su-Jian Song-Ink (Plan A) Light Mode and Obsidian Xuan-Ink Dark Mode in globals.css & ANTIGRAVITY.md', () => {
    const css = readFileSync(resolve(__dirname, '../../app/globals.css'), 'utf8')
    const spec = readFileSync(resolve(__dirname, '../../../ANTIGRAVITY.md'), 'utf8')
    const layout = readFileSync(resolve(__dirname, '../../app/layout.tsx'), 'utf8')
    const home = readFileSync(resolve(__dirname, '../../app/page.tsx'), 'utf8')
    const divination = readFileSync(resolve(__dirname, '../../app/divination/page.tsx'), 'utf8')

    // Plan A Light Mode tokens
    expect(css).toContain('--bg-primary: #f3efe6;')
    expect(css).toContain('--bg-surface: #faf8f3;')
    expect(css).toContain('--bg-elevated: #ebe5d8;')
    expect(css).toContain('--text-primary: #1c1915;')
    expect(css).toContain('--gold: #946a0b;')

    // Obsidian Xuan-Ink Dark Mode tokens
    expect(css).toContain('--bg-primary: #0b0c0e;')
    expect(css).toContain('--bg-surface: #131418;')
    expect(css).toContain('--text-primary: #f5f2eb;')
    expect(css).toContain('--gold: #e0b865;')

    // Documented in design standard
    expect(spec).toContain('Obsidian Xuan-Ink')
    expect(spec).toContain('Su-Jian Song-Ink')
    expect(spec).toContain('#F3EFE6')
    expect(spec).toContain('#0B0C0E')

    // Single global StarField mounted in RootLayout without page-level duplicates
    expect(layout).toContain('<StarField />')
    expect(home).not.toContain('<StarField />')
    expect(divination).not.toContain('<StarField />')
  })
})
