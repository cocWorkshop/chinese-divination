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
