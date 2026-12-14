/**
 * Pure astronomical data & projection primitives for the Ancient Chinese
 * Astronomy global celestial sky (中國古代星象學全局星空).
 *
 * Grounded in the Suzhou Stone Star Chart (蘇州石刻天文圖) and Dunhuang Star
 * Chart (敦煌星圖): Polaris celestial pole, revolving Big Dipper (北斗七星),
 * 23.44° tilted Ecliptic belt (黃道帶), Four Symbols / 28-Mansion asterisms,
 * and 4 realistic meteor archetypes.
 */

export const CELESTIAL_DRIFT_DEG_PER_SEC = 0.08 // Serene meditative rotation (沉靜 0.08°/s)
export const ECLIPTIC_OBLIQUITY_DEG = 23.44     // Authentic Earth axial tilt (黃赤交角)

export type StarTint = 'gold' | 'antares' | 'vega'
export type MeteorKind = 'micro' | 'classic' | 'bolide'
export type MeteorTint = 'gold' | 'pearl' | 'ember'

export interface PolarStar {
  a: number   // angle in radians around Polaris
  r: number   // radius fraction of min(width, height)
  mag: number // visual radius
}

export interface MansionStar {
  dl: number // ecliptic longitude offset in degrees
  db: number // ecliptic latitude offset in degrees
  mag: number
  tint?: StarTint
}

export interface EclipticMansion {
  name: string
  quadrant: '青龍' | '玄武' | '白虎' | '朱雀'
  lon: number // base ecliptic longitude (0..360 deg)
  stars: readonly MansionStar[]
  edges: readonly [number, number][]
}

export interface FieldStar {
  angle: number
  radiusFrac: number
  mag: number
  baseAlpha: number
  alphaAmp: number
  phase: number
  twinkleSpeed: number
  isPearl: boolean
  paletteIdx: number
  crossGlint: boolean
}

export interface MeteorSpark {
  x: number
  y: number
  vx: number
  vy: number
  a: number
  r: number
  decay: number
}

export interface MeteorSpec {
  kind: MeteorKind
  x: number
  y: number
  angle: number
  speed: number
  tint: MeteorTint
  traveled: number
  maxDist: number
  tailRatio: number
  peakAlpha: number
  width: number
  flareAt: number
  flareAmp: number
  headBloom: number
  sparkChance: number
  sparks: MeteorSpark[]
}

/** Big Dipper (北斗七星) revolving around Polaris (北極紫微). */
export const BIG_DIPPER: {
  name: string
  stars: readonly PolarStar[]
  edges: readonly [number, number][]
} = {
  name: '北斗',
  stars: [
    { a: 0.10, r: 0.165, mag: 2.0 }, // 天樞 Dubhe
    { a: 0.25, r: 0.195, mag: 1.7 }, // 天璇 Merak
    { a: 0.45, r: 0.225, mag: 1.6 }, // 天璣 Phecda
    { a: 0.44, r: 0.175, mag: 1.4 }, // 天權 Megrez
    { a: 0.66, r: 0.160, mag: 2.0 }, // 玉衡 Alioth
    { a: 0.88, r: 0.155, mag: 1.8 }, // 開陽 Mizar
    { a: 1.16, r: 0.180, mag: 1.9 }, // 瑤光 Alkaid
  ],
  edges: [
    [0, 1], [1, 2], [2, 3], [3, 0], [3, 4], [4, 5], [5, 6],
  ],
}

/** Representative Four-Symbol 28-Mansion asterisms along the tilted Ecliptic belt. */
export const ECLIPTIC_MANSIONS: readonly EclipticMansion[] = [
  // 東方青龍 (0° – 90°)
  {
    name: '角宿',
    quadrant: '青龍',
    lon: 22,
    stars: [
      { dl: 0, db: -2.0, mag: 2.3, tint: 'vega' }, // 角宿一 Spica
      { dl: 3.5, db: 9.0, mag: 1.5 },
    ],
    edges: [[0, 1]],
  },
  {
    name: '心宿',
    quadrant: '青龍',
    lon: 68,
    stars: [
      { dl: -3.2, db: -1.5, mag: 1.6 },
      { dl: 0, db: -4.5, mag: 2.5, tint: 'antares' }, // 心宿二 大火 Antares
      { dl: 3.6, db: -7.5, mag: 1.5 },
    ],
    edges: [[0, 1], [1, 2]],
  },
  // 北方玄武 (90° – 180°)
  {
    name: '斗宿',
    quadrant: '玄武',
    lon: 118,
    stars: [
      { dl: -6, db: -5, mag: 1.7 },
      { dl: -2, db: -3, mag: 1.6 },
      { dl: 1, db: -6, mag: 1.8 },
      { dl: 5, db: -5, mag: 2.0 },
      { dl: 7, db: -1, mag: 1.6 },
      { dl: 3, db: 1, mag: 1.5 },
    ],
    edges: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 1]],
  },
  {
    name: '危宿',
    quadrant: '玄武',
    lon: 164,
    stars: [
      { dl: -4, db: 8, mag: 1.6 },
      { dl: 1, db: 11, mag: 1.7 },
      { dl: 6, db: 4, mag: 1.9 },
    ],
    edges: [[0, 1], [1, 2]],
  },
  // 西方白虎 (180° – 270°)
  {
    name: '昴宿',
    quadrant: '白虎',
    lon: 214,
    stars: [
      { dl: -1.8, db: 4.5, mag: 1.6 },
      { dl: -0.4, db: 3.4, mag: 1.8 },
      { dl: 0.9, db: 4.8, mag: 1.5 },
      { dl: 1.6, db: 3.2, mag: 1.4 },
      { dl: -0.8, db: 2.2, mag: 1.3 },
      { dl: 0.5, db: 2.0, mag: 1.3 },
    ],
    edges: [[0, 1], [1, 2], [2, 3], [1, 4], [4, 5]],
  },
  {
    name: '參宿',
    quadrant: '白虎',
    lon: 256,
    stars: [
      { dl: -5.5, db: 9.5, mag: 2.4, tint: 'antares' }, // 參宿四 Betelgeuse
      { dl: 4.5, db: 8.0, mag: 1.8 },
      { dl: -2.0, db: -0.6, mag: 2.0 },
      { dl: 0.0, db: 0.0, mag: 2.1 },
      { dl: 2.0, db: 0.6, mag: 2.0 },
      { dl: -4.8, db: -9.5, mag: 1.6 },
      { dl: 5.5, db: -9.0, mag: 2.4, tint: 'vega' }, // 參宿七 Rigel
    ],
    edges: [[0, 1], [0, 2], [1, 4], [2, 3], [3, 4], [2, 5], [4, 6], [5, 6]],
  },
  // 南方朱雀 (270° – 360°)
  {
    name: '井宿',
    quadrant: '朱雀',
    lon: 304,
    stars: [
      { dl: -5, db: 6, mag: 1.8 },
      { dl: -2, db: 1, mag: 1.6 },
      { dl: 2, db: -3, mag: 1.9 },
      { dl: 6, db: 4, mag: 2.0 },
      { dl: 3, db: 9, mag: 1.6 },
      { dl: -1, db: 11, mag: 1.5 },
    ],
    edges: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 0]],
  },
  {
    name: '翼宿',
    quadrant: '朱雀',
    lon: 344,
    stars: [
      { dl: -6, db: -5, mag: 1.5 },
      { dl: -2, db: -1, mag: 1.7 },
      { dl: 2, db: -4, mag: 1.6 },
      { dl: 6, db: -2, mag: 1.5 },
      { dl: 1, db: 4, mag: 1.5 },
    ],
    edges: [[0, 1], [1, 2], [2, 3], [1, 4], [4, 2]],
  },
]

/**
 * Approximate solar ecliptic longitude in degrees (0° = Vernal Equinox ~Mar 21).
 */
export function getCurrentSolarLongitudeDeg(date: Date = new Date()): number {
  const startOfYear = new Date(date.getFullYear(), 0, 1)
  const dayOfYear = (date.getTime() - startOfYear.getTime()) / 86_400_000
  return ((((dayOfYear - 80) / 365.2422) * 360) % 360 + 360) % 360
}

/**
 * Project an ecliptic coordinate `(lonDeg, latDeg)` onto the tilted 23.44°
 * Chinese star-chart dome centered near `(poleX, poleY)`.
 */
export function projectEclipticPoint(
  lonDeg: number,
  latDeg: number,
  celestialAngleDeg: number,
  poleX: number,
  poleY: number,
  scale: number,
  width: number,
  height: number,
): { x: number; y: number; visible: boolean } {
  const obl = (ECLIPTIC_OBLIQUITY_DEG * Math.PI) / 180
  const rad = ((lonDeg - celestialAngleDeg) * Math.PI) / 180
  const lat = (latDeg * Math.PI) / 180

  const eclRadius = scale * 0.54
  const eclOffsetX = -Math.sin(obl) * scale * 0.16
  const eclOffsetY = Math.cos(obl) * scale * 0.15

  const r = eclRadius * (1 - lat * 0.72)
  const x = poleX + eclOffsetX + Math.cos(rad) * r * 1.18
  const y = poleY + eclOffsetY + Math.sin(rad) * r * 0.86
  const visible = x > -80 && x < width + 80 && y > -80 && y < height + 80
  return { x, y, visible }
}

/** Deterministic starfield generator for visually balanced co-rotating dome stars. */
export function generateFieldStars(count: number, seed = 20261213): FieldStar[] {
  let state = seed >>> 0
  const nextRand = () => {
    state = (state * 1664525 + 1013904223) >>> 0
    return state / 0x100000000
  }

  const stars: FieldStar[] = []
  for (let i = 0; i < count; i++) {
    const tier = nextRand()
    const mag =
      tier < 0.09
        ? 1.55 + nextRand() * 0.75
        : tier < 0.35
          ? 0.95 + nextRand() * 0.55
          : 0.45 + nextRand() * 0.45
    stars.push({
      angle: nextRand() * Math.PI * 2,
      radiusFrac: 0.04 + Math.sqrt(nextRand()) * 1.18,
      mag,
      baseAlpha: 0.18 + nextRand() * 0.40,
      alphaAmp: 0.12 + nextRand() * 0.22,
      phase: nextRand() * Math.PI * 2,
      twinkleSpeed: 0.0009 + nextRand() * 0.0018,
      isPearl: nextRand() < 0.34,
      paletteIdx: Math.floor(nextRand() * 3),
      crossGlint: mag > 1.85,
    })
  }
  return stars
}

/**
 * Create a meteor from one of 3 base archetypes (`micro`, `classic`, `bolide`)
 * with varied entry quadrant, glide angle, velocity, distance, brightness,
 * spectral tint, and fragmentation spark probability.
 */
export function createMeteorSpec(
  kind: MeteorKind,
  width: number,
  height: number,
  rng: () => number = Math.random,
  overrides: Partial<Pick<MeteorSpec, 'x' | 'y' | 'angle' | 'peakAlpha' | 'width' | 'tint'>> = {},
): MeteorSpec {
  const goRight = rng() < 0.58
  const defaultAngle = goRight
    ? ((16 + rng() * 34) * Math.PI) / 180
    : ((130 + rng() * 34) * Math.PI) / 180
  const x = overrides.x ?? (goRight ? width * (0.04 + rng() * 0.62) : width * (0.34 + rng() * 0.62))
  const y = overrides.y ?? height * (0.03 + rng() * 0.38)
  const angle = overrides.angle ?? defaultAngle

  const tintPool: readonly MeteorTint[] =
    kind === 'bolide'
      ? ['ember', 'gold', 'pearl']
      : kind === 'micro'
        ? ['pearl', 'gold']
        : ['gold', 'pearl', 'gold', 'ember']
  const tint = overrides.tint ?? tintPool[Math.floor(rng() * tintPool.length)]

  if (kind === 'micro') {
    return {
      kind,
      x,
      y,
      angle,
      speed: 13 + rng() * 7,
      tint,
      traveled: 0,
      maxDist: 110 + rng() * 140,
      tailRatio: 0.42 + rng() * 0.16,
      peakAlpha: overrides.peakAlpha ?? (0.38 + rng() * 0.22),
      width: overrides.width ?? (0.7 + rng() * 0.35),
      flareAt: 0.45,
      flareAmp: 0,
      headBloom: 2.8,
      sparkChance: 0,
      sparks: [],
    }
  }

  if (kind === 'bolide') {
    return {
      kind,
      x,
      y,
      angle,
      speed: 6.2 + rng() * 3.2,
      tint,
      traveled: 0,
      maxDist: Math.max(280, Math.min(width, height) * (0.48 + rng() * 0.32)),
      tailRatio: 0.52 + rng() * 0.14,
      peakAlpha: overrides.peakAlpha ?? 0.96,
      width: overrides.width ?? (1.85 + rng() * 0.65),
      flareAt: 0.62 + rng() * 0.14,
      flareAmp: 0.55,
      headBloom: 10.5,
      sparkChance: 0.72,
      sparks: [],
    }
  }

  return {
    kind: 'classic',
    x,
    y,
    angle,
    speed: 8.2 + rng() * 5.8,
    tint,
    traveled: 0,
    maxDist: 220 + rng() * 320,
    tailRatio: 0.38 + rng() * 0.18,
    peakAlpha: overrides.peakAlpha ?? (0.62 + rng() * 0.28),
    width: overrides.width ?? (1.05 + rng() * 0.55),
    flareAt: 0.52 + rng() * 0.15,
    flareAmp: 0.18,
    headBloom: 5.5,
    sparkChance: 0.24,
    sparks: [],
  }
}

/**
 * Smooth atmospheric entry brightness envelope (`0..1`):
 * ignites over first 16%, peaks with optional mid-flight flare, tapers out cleanly.
 */
export function evaluateMeteorEnvelope(progress: number, flareAt: number, flareAmp: number): number {
  if (progress <= 0 || progress >= 1) return 0
  const fadeIn = Math.min(1, progress / 0.16)
  const fadeOut = progress > 0.62 ? Math.max(0, 1 - (progress - 0.62) / 0.38) : 1
  const flareDist = Math.abs(progress - flareAt)
  const flareBoost = flareAmp > 0 ? Math.exp(-(flareDist * flareDist) / 0.008) * flareAmp : 0
  return Math.min(1, fadeIn * fadeOut * (1 + flareBoost))
}

/**
 * Compute natural delay (ms) until the next meteor based on recent user interaction
 * cadence within the sliding activity window. Higher interaction gently increases
 * meteor frequency while remaining poised and restrained.
 */
export function computeMeteorCooldownMs(
  recentActivityCount: number,
  rng: () => number = Math.random,
): number {
  const clamped = Math.max(0, Math.min(12, Math.floor(recentActivityCount)))
  if (clamped >= 5) {
    // Active browsing/clicking: lively celestial response (0.9s - 2.2s)
    return 900 + rng() * 1300
  }
  if (clamped >= 2) {
    // Moderate engagement: heightened shimmer (2.0s - 4.4s)
    return 2000 + rng() * 2400
  }
  // Tranquil idle sky: serene pacing (4.6s - 10.6s)
  return 4600 + rng() * 6000
}

// ─────────────────────────────────────────────────────────────────────────────
// Divination Ritual Mode — Classical Chinese Cosmology & Astronomy Linkage
//
// Grounded in:
//   - Earth Plate (地盤靜): Post-Heaven Bagua (後天八卦, 初爻向心/上爻向外),
//     24 Mountains locked "一卦管三山" (地盤正針), Shao Yong Fu-Xi 64-Hexagram
//     Circle (先天六十四卦圓圖, 乾南坤北), and Vermillion Tianxin Crosshair.
//   - Sky Plate (天盤旋): 28 Lunar Mansions CCW true RA order anchored on
//     《尚書·堯典》四仲中星 (星/房/虛/昴), Ziwei Left(8)/Right(7) Enclosure,
//     North Dipper (斗柄指角), South Dipper (斗宿天河畔), Four-Symbol Star
//     Chains + Han bronze-mirror watermarks, Milky Way (箕斗↔參井) + Vega/Altair,
//     and Five Classical Planets (五緯順行自西向東) along the 23.44° Ecliptic.
// ─────────────────────────────────────────────────────────────────────────────

export const RITUAL_DRIFT_DEG_PER_SEC = 2.4

export interface CelestialRitualPayload {
  active: boolean
  centerX?: number
  centerY?: number
  coreRadius?: number
  slotRadius?: number
  safeTopY?: number
  safeBottomY?: number
  safeLeftX?: number
  safeRightX?: number
}

export interface BaguaPalace {
  name: string
  /** Trigram lines ordered `[上爻(outer), 中爻(middle), 初爻(inner toward Taiji)]` */
  lines: readonly [0 | 1, 0 | 1, 0 | 1]
}

export interface RitualPolarStar {
  a: number
  r: number
  m: number
}

export interface FourSymbolStar {
  da: number
  r: number
  m: number
  tint?: StarTint
}

export interface FourSymbolConstellation {
  id: 'bird' | 'dragon' | 'turtle' | 'tiger'
  label: string
  baseAngle: number
  stars: readonly FourSymbolStar[]
  edges: readonly [number, number][]
}

export interface ClassicalPlanetSpec {
  name: string
  element: '金' | '木' | '水' | '火' | '土'
  angle: number
  speed: number // rad/s counter-clockwise (prograde 自西向東)
  r: number
  darkRGB: string
  lightRGB: string
}

export interface MilkyWayDust {
  t: number
  w: number
  r: number
  a: number
  p: number
}

export interface HexagramCircleSlot {
  theta: number
  /** 6-bit integer: bit 5 (MSB) = 初爻 (innermost), bit 0 (LSB) = 上爻 (outermost) */
  value: number
  half: 'east' | 'west'
}

/** Post-Heaven Bagua (後天八卦 — South=Top 離, West=Right 兌, North=Bottom 坎, East=Left 震). */
export const POST_HEAVEN_BAGUA: readonly BaguaPalace[] = [
  { name: '離', lines: [1, 0, 1] },
  { name: '坤', lines: [0, 0, 0] },
  { name: '兌', lines: [0, 1, 1] },
  { name: '乾', lines: [1, 1, 1] },
  { name: '坎', lines: [0, 1, 0] },
  { name: '艮', lines: [1, 0, 0] },
  { name: '震', lines: [0, 0, 1] },
  { name: '巽', lines: [1, 1, 0] },
]

/** Earth Plate 24 Mountains (地盤正針二十四山), clockwise from 午 (South/Top), locked to Bagua ("一卦管三山"). */
export const TWENTY_FOUR_MOUNTAINS: readonly string[] = [
  '午', '丁', '未', '坤', '申', '庚',
  '酉', '辛', '戌', '乾', '亥', '壬',
  '子', '癸', '丑', '艮', '寅', '甲',
  '卯', '乙', '辰', '巽', '巳', '丙',
]

/**
 * Sky Plate 28 Lunar Mansions (天盤二十八宿), ordered counter-clockwise (true increasing RA:
 * 東青龍 → 北玄武 → 西白虎 → 南朱雀) anchored on the 4 Mid-Season Culmination Stars (星/房/虛/昴).
 */
export const TWENTY_EIGHT_MANSIONS_CCW: readonly string[] = [
  '星', '張', '翼', '軫',
  '角', '亢', '氐', '房', '心', '尾', '箕',
  '斗', '牛', '女', '虛', '危', '室', '壁',
  '奎', '婁', '胃', '昴', '畢', '觜', '參',
  '井', '鬼', '柳',
]

/** Ziwei Left Enclosure (紫微左垣八星) & Right Enclosure (紫微右垣七星) cradling Polaris. */
export const ZIWEI_LEFT_WALL: readonly RitualPolarStar[] = [
  { a: -2.62, r: 1.09, m: 1.5 }, { a: -2.30, r: 1.13, m: 1.6 },
  { a: -1.96, r: 1.15, m: 1.5 }, { a: -1.62, r: 1.14, m: 1.7 },
  { a: -1.28, r: 1.12, m: 1.5 }, { a: -0.96, r: 1.09, m: 1.6 },
  { a: -0.66, r: 1.07, m: 1.5 }, { a: -0.38, r: 1.09, m: 1.6 },
]

export const ZIWEI_RIGHT_WALL: readonly RitualPolarStar[] = [
  { a: 0.42, r: 1.10, m: 1.6 }, { a: 0.78, r: 1.14, m: 1.5 },
  { a: 1.16, r: 1.16, m: 1.7 }, { a: 1.54, r: 1.15, m: 1.5 },
  { a: 1.90, r: 1.13, m: 1.6 }, { a: 2.24, r: 1.10, m: 1.5 },
  { a: 2.56, r: 1.08, m: 1.6 },
]

/** North Dipper (北斗七星) aligned with true RA so 搖光 points toward 東方青龍·角宿 ("斗柄指角"). */
export const RITUAL_NORTH_DIPPER: {
  stars: readonly RitualPolarStar[]
  edges: readonly [number, number][]
} = {
  stars: [
    { a: -1.86, r: 1.20, m: 2.1 }, // 天樞
    { a: -1.88, r: 1.32, m: 1.8 }, // 天璇
    { a: -2.12, r: 1.35, m: 1.7 }, // 天璣
    { a: -2.18, r: 1.23, m: 1.6 }, // 天權
    { a: -2.38, r: 1.24, m: 2.1 }, // 玉衡
    { a: -2.52, r: 1.28, m: 1.9 }, // 開陽
    { a: -2.66, r: 1.36, m: 2.3 }, // 搖光 (斗柄尖端遙指角宿)
  ],
  edges: [[0, 1], [1, 2], [2, 3], [3, 0], [3, 4], [4, 5], [5, 6]],
}

/** South Dipper (南斗六星) positioned authentically in 北方玄武·斗宿 along the bank of 天河. */
export const RITUAL_SOUTH_DIPPER: {
  stars: readonly RitualPolarStar[]
  edges: readonly [number, number][]
} = {
  stars: [
    { a: 2.18, r: 1.24, m: 1.9 },
    { a: 2.08, r: 1.28, m: 1.8 },
    { a: 1.98, r: 1.32, m: 2.0 },
    { a: 1.87, r: 1.37, m: 2.1 },
    { a: 1.82, r: 1.28, m: 1.7 },
    { a: 1.93, r: 1.23, m: 1.6 },
  ],
  edges: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 2]],
}

/** Complete Four-Symbol Star Chains locked rigidly to the 28 Lunar Mansions. */
export const FOUR_SYMBOL_CONSTELLATIONS: readonly FourSymbolConstellation[] = [
  {
    id: 'bird',
    label: '南方朱雀 · 井柳翼',
    baseAngle: -Math.PI / 2,
    stars: [
      { da: 0.34, r: 1.54, m: 1.7 }, { da: 0.22, r: 1.49, m: 1.9 },
      { da: 0.10, r: 1.45, m: 1.8 }, { da: 0.00, r: 1.42, m: 2.2 },
      { da: -0.10, r: 1.46, m: 1.8 }, { da: -0.22, r: 1.50, m: 1.9 },
      { da: -0.34, r: 1.56, m: 1.7 }, { da: 0.00, r: 1.54, m: 1.6 },
    ],
    edges: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [3, 7], [2, 7], [4, 7]],
  },
  {
    id: 'dragon',
    label: '東方青龍 · 角心尾',
    baseAngle: Math.PI,
    stars: [
      { da: 0.36, r: 1.45, m: 2.3, tint: 'vega' },
      { da: 0.24, r: 1.51, m: 1.7 },
      { da: 0.11, r: 1.48, m: 1.9 },
      { da: -0.02, r: 1.53, m: 2.6, tint: 'antares' },
      { da: -0.14, r: 1.58, m: 1.8 },
      { da: -0.25, r: 1.55, m: 1.9 },
      { da: -0.34, r: 1.48, m: 1.8 },
      { da: -0.39, r: 1.53, m: 1.6 },
    ],
    edges: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7]],
  },
  {
    id: 'turtle',
    label: '北方玄武 · 危室壁',
    baseAngle: Math.PI / 2,
    stars: [
      { da: 0.26, r: 1.51, m: 1.8 }, { da: 0.12, r: 1.45, m: 1.9 },
      { da: -0.02, r: 1.44, m: 2.0 }, { da: -0.16, r: 1.47, m: 1.8 },
      { da: -0.15, r: 1.58, m: 1.9 }, { da: 0.02, r: 1.59, m: 2.0 },
      { da: 0.18, r: 1.56, m: 1.6 }, { da: -0.28, r: 1.53, m: 1.7 },
    ],
    edges: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 1], [3, 7]],
  },
  {
    id: 'tiger',
    label: '西方白虎 · 昴畢參',
    baseAngle: 0,
    stars: [
      { da: 0.22, r: 1.48, m: 1.5 }, { da: 0.19, r: 1.51, m: 1.7 }, { da: 0.16, r: 1.47, m: 1.4 },
      { da: -0.26, r: 1.44, m: 2.5, tint: 'antares' }, { da: -0.08, r: 1.43, m: 1.9 },
      { da: -0.21, r: 1.53, m: 2.0 }, { da: -0.17, r: 1.54, m: 2.1 }, { da: -0.13, r: 1.55, m: 2.0 },
      { da: -0.27, r: 1.63, m: 1.7 }, { da: -0.07, r: 1.62, m: 2.5, tint: 'vega' },
    ],
    edges: [[0, 1], [1, 2], [3, 5], [4, 7], [5, 6], [6, 7], [5, 8], [7, 9], [8, 9]],
  },
]

/** Five Classical Planets (五緯：金木水火土) moving prograde (自西向東 / CCW) along the Ecliptic. */
export const FIVE_CLASSICAL_PLANETS: readonly ClassicalPlanetSpec[] = [
  { name: '太白', element: '金', angle: 0.4, speed: 0.095, r: 2.3, darkRGB: '250, 242, 216', lightRGB: '140, 104, 24' },
  { name: '歲星', element: '木', angle: 1.9, speed: 0.032, r: 2.4, darkRGB: '192, 222, 190', lightRGB: '62, 118, 80' },
  { name: '辰星', element: '水', angle: 3.1, speed: 0.145, r: 1.9, darkRGB: '196, 220, 245', lightRGB: '64, 98, 132' },
  { name: '熒惑', element: '火', angle: 4.5, speed: 0.068, r: 2.2, darkRGB: '234, 126, 98', lightRGB: '176, 62, 46' },
  { name: '鎮星', element: '土', angle: 5.6, speed: 0.019, r: 2.3, darkRGB: '226, 186, 112', lightRGB: '154, 104, 32' },
]

/**
 * Generates the authentic Shao Yong / Fu Xi 64-Hexagram Circle (邵雍《先天六十四卦圓圖》):
 * - South (Top): 乾(63) on East edge, 姤(31) on West edge
 * - North (Bottom): 復(32) on East edge, 坤(0) on West edge
 * - East half (32): 初爻 (bit 5) = 1 (陽儀); West half (32): 初爻 (bit 5) = 0 (陰儀)
 */
export function getShaoYongHexagramCircle(): HexagramCircleSlot[] {
  const slots: HexagramCircleSlot[] = []
  for (let i = 0; i < 32; i++) {
    const offset = ((i + 0.5) / 64) * Math.PI * 2
    slots.push({ theta: -Math.PI / 2 - offset, value: 63 - i, half: 'east' })
    slots.push({ theta: -Math.PI / 2 + offset, value: 31 - i, half: 'west' })
  }
  return slots
}

/** Deterministic fine stardust stipple along the Milky Way (天河銀漢). */
export function generateMilkyWayDust(count: number, seed = 20261214): MilkyWayDust[] {
  let state = seed >>> 0
  const nextRand = () => {
    state = (state * 1664525 + 1013904223) >>> 0
    return state / 0x100000000
  }
  const dust: MilkyWayDust[] = []
  for (let i = 0; i < count; i++) {
    const t = (nextRand() - 0.5) * 2.1
    const w = (nextRand() - 0.5) + (nextRand() - 0.5)
    dust.push({
      t,
      w: w * 0.12,
      r: 0.45 + nextRand() * 0.95,
      a: 0.08 + nextRand() * 0.22,
      p: nextRand() * Math.PI * 2,
    })
  }
  return dust
}

/** Shortest wrapped angular distance in `[0, π]`. */
export function angularDist(a: number, b: number): number {
  let d = (a - b) % (Math.PI * 2)
  if (d > Math.PI) d -= Math.PI * 2
  if (d < -Math.PI) d += Math.PI * 2
  return Math.abs(d)
}
