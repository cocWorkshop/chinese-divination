/**
 * Studio-grade physically modeled Web Audio ritual synthesizer for Chinese divination:
 *
 * Uses Modal Filter Bank excitation, Karplus-Strong physical plucked silk-string
 * synthesis (Guqin), and a procedurally baked Stereo Wooden-Hall Convolution Reverb
 * (ConvolverNode) — zero external audio assets, zero arcade/slot-machine feel.
 *
 * Includes 4 distinct solemn acoustic profiles per system, rotated randomly per cast:
 *
 * - LiuYao / IChing (六爻／易經):
 *   - L1: Authentic Bronze Foley (古錢落案・真銅實感)
 *   - L2: Bronze Coins + Deep Temple Singing Bowl (青銅落案・古剎頌缽)
 *   - L3: Bamboo Tube + Jade Counter & Chime (竹筒搖錢・冷玉扣案)
 *   - L4: Ultra-Minimal Sanctuary + Distant Monastery Bell (玄門靜響・沉鐘低迴)
 *
 * - MeiHua (梅花易數):
 *   - M1: Pure Carved Rosewood Bagua Dial (紫檀羅盤・純木軸齒)
 *   - M2: Rosewood Dial + Karplus-Strong Guqin Harmonics (古琴散音・空谷餘韻)
 *   - M3: Jade Bead Detents + Ancient Bianqing Stone Chime (古玉編磬・清越空靈)
 *   - M4: Temple Sandalwood Woodblock + Distant Bell (檀木禪叩・遠寺梵鐘)
 */

export type LiuyaoSoundProfile = 'L1' | 'L2' | 'L3' | 'L4'
export type MeihuaSoundProfile = 'M1' | 'M2' | 'M3' | 'M4'

export const LIUYAO_SOUND_PROFILES: readonly LiuyaoSoundProfile[] = ['L1', 'L2', 'L3', 'L4'] as const
export const MEIHUA_SOUND_PROFILES: readonly MeihuaSoundProfile[] = ['M1', 'M2', 'M3', 'M4'] as const

/** Distinct fundamental plate frequencies (Hz) for the three antique bronze cash coins. */
export const BRONZE_COIN_BASE_FREQS = [3120, 3410, 2890] as const

/** Authentic inharmonic annular-disc vibrational mode ratios (cast bronze coin with square hole). */
export const BRONZE_COIN_MODE_RATIOS = [1.0, 1.007, 1.585, 2.29, 3.12] as const

/** Solemn low-mid bronze temple singing bowl / monastery bell root frequencies (Hz). */
export const YAO_SEAL_FREQS = {
  staticLine: [146.83, 220.0] as const, // D3 / A3 quiet grounded resonance
  changingLine: [82.41, 110.0, 146.83, 440.0] as const, // E2 / A2 / D3 / A4 solemn roots
} as const

/** Ancient Chinese D-Gong pentatonic scale (宮商角徵羽: D4, E4, F#4, A4, B4, D5). */
export const MEIHUA_PENTATONIC_HZ = [293.66, 329.63, 369.99, 440.0, 493.88, 587.33] as const

/** Deep Guqin open-string fifth (D3, A3) + Ancient Bianqing Jade Chime (D5, A5). */
export const MEIHUA_SEAL_FREQS = {
  guqin: [146.83, 220.0] as const,
  jadeChime: [587.33, 880.0] as const,
} as const

/** Pick a random profile from a pool, avoiding immediate repeat of `previous` when possible. */
function pickRandomFrom<T>(pool: readonly T[], previous?: T | null, rng: () => number = Math.random): T {
  const candidates = previous && pool.length > 1 ? pool.filter(p => p !== previous) : pool
  const idx = Math.floor(Math.max(0, Math.min(0.999999, rng())) * candidates.length)
  return candidates[idx]
}

export function pickRandomLiuyaoProfile(
  previous?: LiuyaoSoundProfile | null,
  rng: () => number = Math.random,
): LiuyaoSoundProfile {
  return pickRandomFrom(LIUYAO_SOUND_PROFILES, previous, rng)
}

export function pickRandomMeihuaProfile(
  previous?: MeihuaSoundProfile | null,
  rng: () => number = Math.random,
): MeihuaSoundProfile {
  return pickRandomFrom(MEIHUA_SOUND_PROFILES, previous, rng)
}

interface AudioEngine {
  ac: AudioContext
  dryBus: GainNode
  wetBus: GainNode
  noiseBuf: AudioBuffer
}

let engine: AudioEngine | null = null
let shakeCursor = 0

function getEngine(): AudioEngine | null {
  if (typeof window === 'undefined') return null
  const Ctx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
  if (!Ctx) return null

  if (!engine) {
    const ac = new Ctx()
    const masterGain = ac.createGain()
    masterGain.gain.value = 0.85

    const dryBus = ac.createGain()
    dryBus.gain.value = 1.0
    const wetBus = ac.createGain()
    wetBus.gain.value = 0.42

    // Deterministic LCG PRNG for consistent acoustic hall IR & noise transients
    let seed = 918273
    const nextRand = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0
      return seed / 0x80000000 - 1
    }

    // Shared 0.3s noise buffer for physical impulse strikes
    const sr = ac.sampleRate
    const nLen = Math.floor(sr * 0.3)
    const noiseBuf = ac.createBuffer(1, nLen, sr)
    const nd = noiseBuf.getChannelData(0)
    for (let i = 0; i < nLen; i++) nd[i] = nextRand()

    dryBus.connect(masterGain)

    // Bake warm wooden-study / temple stereo impulse response (1.85s)
    if (typeof ac.createConvolver === 'function') {
      const convolver = ac.createConvolver()
      const irLen = Math.floor(sr * 1.85)
      const ir = ac.createBuffer(2, irLen, sr)
      for (let ch = 0; ch < 2; ch++) {
        const d = ir.getChannelData(ch)
        let lp = 0
        for (let i = 0; i < irLen; i++) {
          const t = i / sr
          const env = Math.pow(1 - i / irLen, 2.8) * Math.exp(-t * 2.4)
          const raw = nextRand() * env
          lp = lp * 0.78 + raw * 0.22
          d[i] = lp * (ch === 0 ? 1.0 : 0.96)
        }
        const taps = ch === 0 ? [0.017, 0.031, 0.053] : [0.021, 0.036, 0.058]
        taps.forEach((sec, idx) => {
          const pos = Math.floor(sec * sr)
          if (pos < irLen) d[pos] += 0.28 / (idx + 1)
        })
      }
      convolver.buffer = ir
      wetBus.connect(convolver)
      convolver.connect(masterGain)
    } else {
      wetBus.connect(masterGain)
    }

    masterGain.connect(ac.destination)
    engine = { ac, dryBus, wetBus, noiseBuf }
  }

  if (engine.ac.state === 'suspended') {
    engine.ac.resume().catch(() => {})
  }
  return engine
}

function routeToBuses(eng: AudioEngine, node: AudioNode, dry = 1.0, wet = 0.45): void {
  const dg = eng.ac.createGain()
  dg.gain.value = dry
  const wg = eng.ac.createGain()
  wg.gain.value = wet
  node.connect(dg).connect(eng.dryBus)
  node.connect(wg).connect(eng.wetBus)
}

interface ModalMode {
  f: number
  q: number
  g: number
}

/** Modal Filter Bank: excites high-Q physical metallic/wood/stone modes with a brief impulse. */
function triggerModalStrike(
  eng: AudioEngine,
  t: number,
  modes: readonly ModalMode[],
  impulseDur: number,
  impulseHP: number,
  dry = 1.0,
  wet = 0.45,
): void {
  const src = eng.ac.createBufferSource()
  src.buffer = eng.noiseBuf

  const env = eng.ac.createGain()
  env.gain.setValueAtTime(0.0001, t)
  env.gain.linearRampToValueAtTime(1.0, t + 0.0012)
  env.gain.exponentialRampToValueAtTime(0.0001, t + impulseDur)

  const hp = eng.ac.createBiquadFilter()
  hp.type = 'highpass'
  hp.frequency.setValueAtTime(impulseHP, t)
  src.connect(hp).connect(env)

  modes.forEach(m => {
    const bp = eng.ac.createBiquadFilter()
    bp.type = 'bandpass'
    bp.frequency.setValueAtTime(m.f, t)
    bp.Q.setValueAtTime(m.q, t)
    const g = eng.ac.createGain()
    g.gain.setValueAtTime(m.g, t)
    env.connect(bp).connect(g)
    routeToBuses(eng, g, dry, wet)
  })

  src.start(t)
  src.stop(t + impulseDur + 0.01)
}

/** Physical antique bronze coin ring (5 annular-disc modes + sandalwood table thud). */
function triggerBronzeCoinHit(
  eng: AudioEngine,
  t: number,
  coinIdx: number,
  level = 1.0,
  damped = false,
): void {
  const base = BRONZE_COIN_BASE_FREQS[((coinIdx % 3) + 3) % 3]
  const qScale = damped ? 0.35 : 1.0
  triggerModalStrike(
    eng,
    t,
    [
      { f: base * BRONZE_COIN_MODE_RATIOS[0], q: 48 * qScale, g: 0.90 * level },
      { f: base * BRONZE_COIN_MODE_RATIOS[1], q: 42 * qScale, g: 0.45 * level },
      { f: base * BRONZE_COIN_MODE_RATIOS[2], q: 36 * qScale, g: 0.62 * level },
      { f: base * BRONZE_COIN_MODE_RATIOS[3], q: 28 * qScale, g: 0.38 * level },
      { f: base * BRONZE_COIN_MODE_RATIOS[4], q: 20 * qScale, g: 0.18 * level },
    ],
    damped ? 0.004 : 0.0055,
    1600,
    0.95,
    damped ? 0.25 : 0.48,
  )

  if (!damped) {
    const osc = eng.ac.createOscillator()
    const g = eng.ac.createGain()
    osc.type = 'sine'
    osc.frequency.setValueAtTime(165, t)
    osc.frequency.exponentialRampToValueAtTime(72, t + 0.045)
    g.gain.setValueAtTime(0.0001, t)
    g.gain.linearRampToValueAtTime(0.095 * level, t + 0.0025)
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.055)
    osc.connect(g)
    routeToBuses(eng, g, 1.0, 0.28)
    osc.start(t)
    osc.stop(t + 0.065)
  }
}

/** Deep solemn temple bronze singing bowl / monastery bell with organic modal beating pairs. */
function triggerTempleBowl(eng: AudioEngine, t: number, rootHz = 110, level = 0.075, dur = 2.4): void {
  const partials = [
    { f: rootHz, g: 1.0, d: dur },
    { f: rootHz + 1.4, g: 0.58, d: dur * 0.95 },
    { f: rootHz * 2.756, g: 0.34, d: dur * 0.72 },
    { f: rootHz * 2.768, g: 0.18, d: dur * 0.68 },
    { f: rootHz * 5.404, g: 0.09, d: dur * 0.42 },
  ]
  partials.forEach(p => {
    const osc = eng.ac.createOscillator()
    const g = eng.ac.createGain()
    osc.type = 'sine'
    osc.frequency.setValueAtTime(p.f, t)
    g.gain.setValueAtTime(0.0001, t)
    g.gain.linearRampToValueAtTime(level * p.g, t + 0.045)
    g.gain.exponentialRampToValueAtTime(0.0001, t + p.d)
    osc.connect(g)
    routeToBuses(eng, g, 0.75, 0.85)
    osc.start(t)
    osc.stop(t + p.d + 0.05)
  })
}

/** Karplus-Strong physical plucked silk string (authentic Guqin 古琴). */
function triggerGuqinPluck(
  eng: AudioEngine,
  t: number,
  freqHz: number,
  durSec = 2.2,
  level = 0.14,
  brightness = 0.36,
): void {
  const sr = eng.ac.sampleRate
  const totalSamples = Math.floor(sr * durSec)
  const period = Math.max(8, Math.round(sr / freqHz))
  const buf = eng.ac.createBuffer(1, totalSamples, sr)
  const out = buf.getChannelData(0)

  let seed = Math.floor(freqHz * 100) || 1337
  const nextRand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0
    return seed / 0x80000000 - 1
  }
  let prev = 0
  for (let i = 0; i < period; i++) {
    const w = Math.sin((Math.PI * i) / period)
    const n = nextRand() * 0.65 + Math.sin((2 * Math.PI * i) / period) * 0.35
    prev = prev * (1 - brightness) + n * brightness
    out[i] = prev * w
  }
  const damping = 0.9965
  for (let i = period; i < totalSamples; i++) {
    out[i] = damping * (0.52 * out[i - period] + 0.48 * out[i - period + 1])
  }

  const src = eng.ac.createBufferSource()
  src.buffer = buf
  const lp = eng.ac.createBiquadFilter()
  lp.type = 'lowpass'
  lp.frequency.setValueAtTime(freqHz * 4.5, t)
  lp.frequency.exponentialRampToValueAtTime(freqHz * 1.8, t + durSec * 0.8)
  const g = eng.ac.createGain()
  g.gain.setValueAtTime(0.0001, t)
  g.gain.linearRampToValueAtTime(level, t + 0.014)
  g.gain.exponentialRampToValueAtTime(0.0001, t + durSec)

  src.connect(lp).connect(g)
  routeToBuses(eng, g, 0.85, 0.78)
  src.start(t)
}

/** Carved rosewood / sandalwood resonant cavity detent knock. */
function triggerRosewoodDetent(
  eng: AudioEngine,
  t: number,
  pitchHz = 420,
  level = 0.75,
  hollow = false,
): void {
  triggerModalStrike(
    eng,
    t,
    [
      { f: pitchHz, q: hollow ? 18 : 11, g: 1.0 * level },
      { f: pitchHz * 1.48, q: hollow ? 14 : 9, g: 0.55 * level },
      { f: pitchHz * 2.35, q: 7, g: 0.25 * level },
    ],
    0.006,
    180,
    0.95,
    hollow ? 0.55 : 0.30,
  )
}

/** Ancient Jade Stone Chime (古玉編磬 — mineral inharmonic bell modes + felt-mallet strike). */
function triggerJadeChime(eng: AudioEngine, t: number, rootHz = 587.33, level = 0.055, dur = 2.0): void {
  triggerModalStrike(eng, t, [{ f: rootHz * 2.1, q: 16, g: 0.14 }], 0.007, 900, 0.6, 0.6)
  const modes = [
    { f: rootHz, g: 1.0, d: dur },
    { f: rootHz + 0.9, g: 0.45, d: dur * 0.92 },
    { f: rootHz * 2.412, g: 0.22, d: dur * 0.58 },
    { f: rootHz * 3.89, g: 0.08, d: dur * 0.30 },
  ]
  modes.forEach(m => {
    const osc = eng.ac.createOscillator()
    const g = eng.ac.createGain()
    osc.type = 'sine'
    osc.frequency.setValueAtTime(m.f, t)
    g.gain.setValueAtTime(0.0001, t)
    g.gain.linearRampToValueAtTime(level * m.g, t + 0.014)
    g.gain.exponentialRampToValueAtTime(0.0001, t + m.d)
    osc.connect(g)
    routeToBuses(eng, g, 0.72, 0.92)
    osc.start(t)
    osc.stop(t + m.d + 0.05)
  })
}

// ─────────────────────────────────────────────────────────────────────────────
// 1. LiuYao / IChing — 4 Random-Rotated Bronze Coin Profiles (L1..L4)
// ─────────────────────────────────────────────────────────────────────────────

export function playCoinShake(
  enabled: boolean,
  charge = 0.5,
  profile: LiuyaoSoundProfile = 'L2',
): void {
  if (!enabled) return
  try {
    const eng = getEngine()
    if (!eng) return
    const now = eng.ac.currentTime
    const c = Math.max(0, Math.min(1, charge))
    const idx = shakeCursor++
    const intensity = 0.78 + c * 0.34

    if (profile === 'L1' || profile === 'L2') {
      triggerBronzeCoinHit(eng, now, idx % 3, 0.46 * intensity, true)
      triggerBronzeCoinHit(eng, now + 0.032, (idx + 1) % 3, 0.32 * intensity, true)
    } else if (profile === 'L3') {
      // Old bamboo tube cavity + muted bronze coin rattle
      triggerRosewoodDetent(eng, now, 310 + c * 25, 0.52 * intensity, true)
      triggerBronzeCoinHit(eng, now + 0.018, idx % 3, 0.34 * intensity, true)
    } else {
      // L4: Ultra-minimal serene breath + whisper-soft bronze brush
      triggerModalStrike(eng, now, [{ f: 680, q: 2.2, g: 0.14 * intensity }], 0.045, 220, 0.6, 0.5)
      triggerBronzeCoinHit(eng, now + 0.015, idx % 3, 0.18 * intensity, true)
    }
  } catch {
    // Non-fatal if browser blocks autoplay
  }
}

export function playCoinRelease(
  enabled: boolean,
  charge = 0.5,
  profile: LiuyaoSoundProfile = 'L2',
): void {
  if (!enabled) return
  try {
    const eng = getEngine()
    if (!eng) return
    const now = eng.ac.currentTime
    const c = Math.max(0, Math.min(1, charge))
    const g = profile === 'L4' ? 0.11 : 0.16 + c * 0.05
    triggerModalStrike(eng, now, [{ f: 920, q: 1.6, g }], 0.07, 350, 0.6, 0.5)
  } catch {
    // Non-fatal
  }
}

export function playCoinImpact(
  enabled: boolean,
  coinIndex: number,
  bounceIndex: 0 | 1 = 0,
  profile: LiuyaoSoundProfile = 'L2',
): void {
  if (!enabled) return
  try {
    const eng = getEngine()
    if (!eng) return
    const now = eng.ac.currentTime
    const isBounce = bounceIndex === 1

    if (profile === 'L1') {
      triggerBronzeCoinHit(eng, now, coinIndex, isBounce ? 0.36 : 1.0 - coinIndex * 0.05, false)
      if (!isBounce && coinIndex === 2) {
        triggerBronzeCoinHit(eng, now + 0.075, 2, 0.16, true)
      }
    } else if (profile === 'L2') {
      triggerBronzeCoinHit(eng, now, coinIndex, isBounce ? 0.32 : 0.92, false)
    } else if (profile === 'L3') {
      if (!isBounce) {
        triggerRosewoodDetent(eng, now, 270 + coinIndex * 28, 0.64, true)
        triggerBronzeCoinHit(eng, now + 0.006, coinIndex, 0.68, false)
      } else {
        triggerBronzeCoinHit(eng, now, coinIndex, 0.26, true)
      }
    } else {
      // L4: Soft, dark-filtered serene touches
      if (!isBounce) {
        triggerBronzeCoinHit(eng, now, coinIndex, 0.45, true)
        triggerRosewoodDetent(eng, now, 210, 0.42, false)
      } else {
        triggerBronzeCoinHit(eng, now, coinIndex, 0.18, true)
      }
    }
  } catch {
    // Non-fatal
  }
}

export function playYaoSeal(
  enabled: boolean,
  isChanging: boolean,
  profile: LiuyaoSoundProfile = 'L2',
): void {
  if (!enabled) return
  try {
    const eng = getEngine()
    if (!eng) return
    const now = eng.ac.currentTime

    if (profile === 'L1') {
      // Pure foley: silent on static lines; subtle warm bronze undertone on moving lines only
      if (isChanging) {
        triggerTempleBowl(eng, now, 146.83, 0.026, 1.4)
      }
    } else if (profile === 'L2') {
      triggerTempleBowl(
        eng,
        now,
        isChanging ? 110.0 : 146.83,
        isChanging ? 0.075 : 0.042,
        isChanging ? 2.6 : 1.55,
      )
    } else if (profile === 'L3') {
      if (isChanging) {
        triggerJadeChime(eng, now, 440.0, 0.042, 1.65)
      }
    } else {
      // L4: Silent on static lines; distant deep monastery bell (82.4Hz E2) on moving lines
      if (isChanging) {
        triggerTempleBowl(eng, now, 82.41, 0.082, 2.9)
      }
    }
  } catch {
    // Non-fatal
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// 2. MeiHua — 4 Random-Rotated Bagua Dial & Sanctuary Seal Profiles (M1..M4)
// ─────────────────────────────────────────────────────────────────────────────

export function playMeihuaDialStep(
  enabled: boolean,
  stepIndex: number,
  totalSteps: number,
  profile: MeihuaSoundProfile = 'M2',
): void {
  if (!enabled) return
  try {
    const eng = getEngine()
    if (!eng) return
    const now = eng.ac.currentTime
    const p = totalSteps > 1 ? Math.max(0, Math.min(1, stepIndex / (totalSteps - 1))) : 0

    if (profile === 'M1') {
      triggerRosewoodDetent(eng, now, 470 - p * 120, 0.72 - p * 0.15, false)
    } else if (profile === 'M2') {
      triggerRosewoodDetent(eng, now, 380 - p * 90, 0.48, false)
      triggerGuqinPluck(
        eng,
        now + 0.005,
        MEIHUA_PENTATONIC_HZ[stepIndex % MEIHUA_PENTATONIC_HZ.length],
        0.45,
        0.022 * (1 - p * 0.2),
        0.30,
      )
    } else if (profile === 'M3') {
      // Subtle jade bead tap
      triggerModalStrike(
        eng,
        now,
        [
          { f: 1420 - p * 220, q: 24, g: 0.34 },
          { f: 2680 - p * 340, q: 18, g: 0.18 },
        ],
        0.005,
        800,
        0.8,
        0.55,
      )
    } else {
      // M4: Deep hollow sandalwood temple woodblock
      triggerRosewoodDetent(eng, now, 320 - p * 75, 0.78 - p * 0.14, true)
    }
  } catch {
    // Non-fatal
  }
}

export function playMeihuaSettleGlide(
  enabled: boolean,
  profile: MeihuaSoundProfile = 'M2',
): void {
  if (!enabled) return
  try {
    const eng = getEngine()
    if (!eng) return
    const now = eng.ac.currentTime
    const beats = [
      { delay: 0.15, scale: 0.72 },
      { delay: 0.35, scale: 0.48 },
    ] as const

    beats.forEach(b => {
      const t = now + b.delay
      if (profile === 'M3') {
        triggerModalStrike(
          eng,
          t,
          [{ f: 1180, q: 22, g: 0.22 * b.scale }],
          0.005,
          750,
          0.75,
          0.5,
        )
      } else {
        const pitch = profile === 'M4' ? 235 : 310
        triggerRosewoodDetent(eng, t, pitch, 0.48 * b.scale, profile === 'M4')
      }
    })
  } catch {
    // Non-fatal
  }
}

export function playMeihuaHexagramSeal(
  enabled: boolean,
  profile: MeihuaSoundProfile = 'M2',
): void {
  if (!enabled) return
  try {
    const eng = getEngine()
    if (!eng) return
    const now = eng.ac.currentTime

    if (profile === 'M1') {
      // Crisp two-stage carved wood lock-in
      triggerRosewoodDetent(eng, now, 260, 0.95, true)
      triggerRosewoodDetent(eng, now + 0.048, 390, 0.55, false)
    } else if (profile === 'M2') {
      // Karplus-Strong Guqin open-string fifth (D3 + A3 + harmonic D4)
      triggerGuqinPluck(eng, now, MEIHUA_SEAL_FREQS.guqin[0], 2.5, 0.14, 0.36)
      triggerGuqinPluck(eng, now + 0.065, MEIHUA_SEAL_FREQS.guqin[1], 2.2, 0.095, 0.32)
      triggerGuqinPluck(eng, now + 0.15, 293.66, 2.0, 0.055, 0.26)
    } else if (profile === 'M3') {
      // Ancient Bianqing Jade Stone Chime + warm low anchor
      triggerTempleBowl(eng, now, 146.83, 0.030, 1.9)
      triggerJadeChime(eng, now + 0.02, MEIHUA_SEAL_FREQS.jadeChime[0], 0.058, 2.2)
    } else {
      // M4: Soft final woodblock + deep distant temple bronze bell
      triggerRosewoodDetent(eng, now, 230, 0.62, true)
      triggerTempleBowl(eng, now + 0.06, 98.0, 0.088, 2.9)
    }
  } catch {
    // Non-fatal
  }
}

/** Legacy aliases retained for backwards compatibility. */
export function playCastTick(enabled: boolean): void {
  playCoinShake(enabled, 0.5, 'L2')
}

export function playCastLand(enabled: boolean, isHighlight: boolean): void {
  playCoinImpact(enabled, 0, 0, 'L2')
  playYaoSeal(enabled, isHighlight, 'L2')
}
