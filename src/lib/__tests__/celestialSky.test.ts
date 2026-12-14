import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import {
  BIG_DIPPER,
  CELESTIAL_DRIFT_DEG_PER_SEC,
  ECLIPTIC_MANSIONS,
  ECLIPTIC_OBLIQUITY_DEG,
  FIVE_CLASSICAL_PLANETS,
  FOUR_SYMBOL_CONSTELLATIONS,
  POST_HEAVEN_BAGUA,
  RITUAL_DRIFT_DEG_PER_SEC,
  RITUAL_NORTH_DIPPER,
  RITUAL_SOUTH_DIPPER,
  TWENTY_EIGHT_MANSIONS_CCW,
  TWENTY_FOUR_MOUNTAINS,
  ZIWEI_LEFT_WALL,
  ZIWEI_RIGHT_WALL,
  angularDist,
  computeMeteorCooldownMs,
  createMeteorSpec,
  evaluateMeteorEnvelope,
  generateFieldStars,
  generateMilkyWayDust,
  getCurrentSolarLongitudeDeg,
  getShaoYongHexagramCircle,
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

describe('Divination Ritual Mode — Classical Cosmology Accuracy & StarField Linkage', () => {
  it('locks Post-Heaven Bagua (後天八卦) and 24 Mountains (地盤正針) to authentic 一卦管三山 alignment', () => {
    // Clockwise from South (Top): 離, 坤, 兌, 乾, 坎, 艮, 震, 巽
    expect(POST_HEAVEN_BAGUA.map(p => p.name)).toEqual(['離', '坤', '兌', '乾', '坎', '艮', '震', '巽'])
    // Authentic [上爻(outer), 中爻, 初爻(inner toward Taiji)] yao encodings
    expect(POST_HEAVEN_BAGUA[0].lines).toEqual([1, 0, 1]) // 離中虛
    expect(POST_HEAVEN_BAGUA[2].lines).toEqual([0, 1, 1]) // 兌上缺
    expect(POST_HEAVEN_BAGUA[5].lines).toEqual([1, 0, 0]) // 艮覆碗
    expect(POST_HEAVEN_BAGUA[6].lines).toEqual([0, 0, 1]) // 震仰盂
    expect(POST_HEAVEN_BAGUA[7].lines).toEqual([1, 1, 0]) // 巽下斷

    // 24 Mountains: every 3rd entry sits dead-center on its parent Bagua palace
    expect(TWENTY_FOUR_MOUNTAINS).toHaveLength(24)
    expect(TWENTY_FOUR_MOUNTAINS[0]).toBe('午')  // 離 center (丙午丁)
    expect(TWENTY_FOUR_MOUNTAINS[3]).toBe('坤')  // 坤 center (未坤申)
    expect(TWENTY_FOUR_MOUNTAINS[6]).toBe('酉')  // 兌 center (庚酉辛)
    expect(TWENTY_FOUR_MOUNTAINS[9]).toBe('乾')  // 乾 center (戌乾亥)
    expect(TWENTY_FOUR_MOUNTAINS[12]).toBe('子') // 坎 center (壬子癸)
    expect(TWENTY_FOUR_MOUNTAINS[15]).toBe('艮') // 艮 center (丑艮寅)
    expect(TWENTY_FOUR_MOUNTAINS[18]).toBe('卯') // 震 center (甲卯乙)
    expect(TWENTY_FOUR_MOUNTAINS[21]).toBe('巽') // 巽 center (辰巽巳)
  })

  it('orders 28 Lunar Mansions counter-clockwise in true RA anchored on 《尚書·堯典》四仲中星', () => {
    expect(TWENTY_EIGHT_MANSIONS_CCW).toHaveLength(28)
    expect(new Set(TWENTY_EIGHT_MANSIONS_CCW).size).toBe(28)

    // Four Mid-Season Culmination Stars (四仲中星) at cardinal centers
    expect(TWENTY_EIGHT_MANSIONS_CCW[0]).toBe('星')  // 南方朱雀
    expect(TWENTY_EIGHT_MANSIONS_CCW[7]).toBe('房')  // 東方青龍
    expect(TWENTY_EIGHT_MANSIONS_CCW[14]).toBe('虛') // 北方玄武
    expect(TWENTY_EIGHT_MANSIONS_CCW[21]).toBe('昴') // 西方白虎

    // Seamless astronomical junctions across all 4 quadrant boundaries
    expect(TWENTY_EIGHT_MANSIONS_CCW[3]).toBe('軫')
    expect(TWENTY_EIGHT_MANSIONS_CCW[4]).toBe('角')
    expect(TWENTY_EIGHT_MANSIONS_CCW[10]).toBe('箕')
    expect(TWENTY_EIGHT_MANSIONS_CCW[11]).toBe('斗')
    expect(TWENTY_EIGHT_MANSIONS_CCW[17]).toBe('壁')
    expect(TWENTY_EIGHT_MANSIONS_CCW[18]).toBe('奎')
    expect(TWENTY_EIGHT_MANSIONS_CCW[24]).toBe('參')
    expect(TWENTY_EIGHT_MANSIONS_CCW[25]).toBe('井')
  })

  it('generates the authentic Shao Yong Fu-Xi 64-Hexagram Circle (乾南坤北、陽東陰西)', () => {
    const circle = getShaoYongHexagramCircle()
    expect(circle).toHaveLength(64)
    expect(new Set(circle.map(c => c.value)).size).toBe(64)

    const east = circle.filter(c => c.half === 'east')
    const west = circle.filter(c => c.half === 'west')
    expect(east).toHaveLength(32)
    expect(west).toHaveLength(32)

    // South (Top) boundary: 乾(63 = 111111) on East, 姤(31 = 011111) on West
    expect(east[0].value).toBe(63)
    expect(west[0].value).toBe(31)
    // North (Bottom) boundary: 復(32 = 100000) on East, 坤(0 = 000000) on West
    expect(east[31].value).toBe(32)
    expect(west[31].value).toBe(0)

    // Every East hexagram has 初爻 (bit 5) = 1 (陽儀); every West hexagram has 初爻 (bit 5) = 0 (陰儀)
    expect(east.every(c => ((c.value >> 5) & 1) === 1)).toBe(true)
    expect(west.every(c => ((c.value >> 5) & 1) === 0)).toBe(true)
  })

  it('validates Ziwei Walls (8+7), North/South Dippers (7+6), Four Symbols, Five Planets, and Milky Way helpers', () => {
    expect(RITUAL_DRIFT_DEG_PER_SEC).toBeGreaterThan(CELESTIAL_DRIFT_DEG_PER_SEC)
    expect(ZIWEI_LEFT_WALL).toHaveLength(8)
    expect(ZIWEI_RIGHT_WALL).toHaveLength(7)
    expect(RITUAL_NORTH_DIPPER.stars).toHaveLength(7)
    expect(RITUAL_SOUTH_DIPPER.stars).toHaveLength(6)
    expect(FOUR_SYMBOL_CONSTELLATIONS).toHaveLength(4)

    for (const fs of FOUR_SYMBOL_CONSTELLATIONS) {
      for (const [u, v] of fs.edges) {
        expect(u).toBeGreaterThanOrEqual(0)
        expect(u).toBeLessThan(fs.stars.length)
        expect(v).toBeGreaterThanOrEqual(0)
        expect(v).toBeLessThan(fs.stars.length)
      }
    }

    // Five Classical Planets ordered by authentic orbital velocity: 辰星 > 太白 > 熒惑 > 歲星 > 鎮星
    expect(FIVE_CLASSICAL_PLANETS).toHaveLength(5)
    const speedOf = (name: string) => FIVE_CLASSICAL_PLANETS.find(p => p.name === name)!.speed
    expect(speedOf('辰星')).toBeGreaterThan(speedOf('太白'))
    expect(speedOf('太白')).toBeGreaterThan(speedOf('熒惑'))
    expect(speedOf('熒惑')).toBeGreaterThan(speedOf('歲星'))
    expect(speedOf('歲星')).toBeGreaterThan(speedOf('鎮星'))

    expect(generateMilkyWayDust(50)).toEqual(generateMilkyWayDust(50))
    expect(angularDist(0, Math.PI * 2)).toBeCloseTo(0, 6)
    expect(angularDist(0.1, -0.1)).toBeCloseTo(0.2, 6)
    expect(angularDist(0, Math.PI)).toBeCloseTo(Math.PI, 6)
  })

  it('wires MysticalLoader and StarField through xuanji:celestialRitual with single-line bottom tip dock', () => {
    const loader = readFileSync(resolve(__dirname, '../../components/MysticalLoader.tsx'), 'utf8')
    const starField = readFileSync(resolve(__dirname, '../../components/StarField.tsx'), 'utf8')
    const events = readFileSync(resolve(__dirname, '../events.ts'), 'utf8')

    expect(events).toContain("'xuanji:celestialRitual': CelestialRitualPayload")

    // MysticalLoader broadcasts live slot bounds and cleans up to { active: false }; no redundant 1st quote line
    expect(loader).toContain("publish('xuanji:celestialRitual'")
    expect(loader).toContain("publish('xuanji:celestialRitual', { active: false })")
    expect(loader).not.toContain('divinationQuotes')
    expect(loader).not.toContain('quoteIndex')

    // StarField subscribes to ritual events and draws Earth Plate + Sky Plate layers
    expect(starField).toContain("subscribe('xuanji:celestialRitual'")
    expect(starField).toContain('POST_HEAVEN_BAGUA')
    expect(starField).toContain('TWENTY_FOUR_MOUNTAINS')
    expect(starField).toContain('TWENTY_EIGHT_MANSIONS_CCW')
    expect(starField).toContain('SHAO_YONG_HEXAGRAMS')
    expect(starField).toContain('FOUR_SYMBOL_CONSTELLATIONS')
    expect(starField).toContain('FIVE_CLASSICAL_PLANETS')
  })
})
