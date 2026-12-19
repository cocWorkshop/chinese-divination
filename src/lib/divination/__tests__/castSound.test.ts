import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import {
  BRONZE_COIN_BASE_FREQS,
  BRONZE_COIN_MODE_RATIOS,
  LIUYAO_SOUND_PROFILES,
  MEIHUA_PENTATONIC_HZ,
  MEIHUA_SEAL_FREQS,
  MEIHUA_SOUND_PROFILES,
  YAO_SEAL_FREQS,
  pickRandomLiuyaoProfile,
  pickRandomMeihuaProfile,
  playCoinImpact,
  playCoinRelease,
  playCoinShake,
  playMeihuaDialStep,
  playMeihuaHexagramSeal,
  playMeihuaSettleGlide,
  playYaoSeal,
} from '../castSound'
import { DIVINATION_SERVICE_CATALOG } from '../serviceCatalog'

describe('Solemn Ritual Casting Audio (8 Modal-Reverb Profiles with Random Rotation)', () => {
  it('models 3 distinct bronze coin fundamentals with authentic inharmonic annular-disc mode ratios', () => {
    expect(BRONZE_COIN_BASE_FREQS).toHaveLength(3)
    expect(new Set(BRONZE_COIN_BASE_FREQS).size).toBe(3)
    for (const f of BRONZE_COIN_BASE_FREQS) {
      expect(f).toBeGreaterThanOrEqual(2500)
      expect(f).toBeLessThanOrEqual(3600)
    }

    // Inharmonic plate ratios (not integer harmonic chords)
    expect(BRONZE_COIN_MODE_RATIOS[0]).toBe(1)
    expect(BRONZE_COIN_MODE_RATIOS.slice(1).every(r => !Number.isInteger(r))).toBe(true)
  })

  it('uses solemn low-mid temple bowl/bell roots and D-Gong pentatonic + Guqin/Jade tuning', () => {
    for (const f of [...YAO_SEAL_FREQS.staticLine, ...YAO_SEAL_FREQS.changingLine]) {
      expect(f).toBeGreaterThanOrEqual(75)
      expect(f).toBeLessThanOrEqual(500)
    }

    for (let i = 1; i < MEIHUA_PENTATONIC_HZ.length; i++) {
      expect(MEIHUA_PENTATONIC_HZ[i]).toBeGreaterThan(MEIHUA_PENTATONIC_HZ[i - 1])
    }

    expect(MEIHUA_SEAL_FREQS.guqin[0]).toBeLessThan(160)
    expect(MEIHUA_SEAL_FREQS.guqin[1] / MEIHUA_SEAL_FREQS.guqin[0]).toBeCloseTo(1.5, 2)
    expect(MEIHUA_SEAL_FREQS.jadeChime[1] / MEIHUA_SEAL_FREQS.jadeChime[0]).toBeCloseTo(1.5, 2)
  })

  it('provides 4 distinct LiuYao profiles and 4 distinct MeiHua profiles with non-repeating random rotation', () => {
    expect(LIUYAO_SOUND_PROFILES).toEqual(['L1', 'L2', 'L3', 'L4'])
    expect(MEIHUA_SOUND_PROFILES).toEqual(['M1', 'M2', 'M3', 'M4'])

    // Full coverage across rng range [0, 1)
    const seenL = new Set([0, 0.3, 0.6, 0.9].map(v => pickRandomLiuyaoProfile(null, () => v)))
    const seenM = new Set([0, 0.3, 0.6, 0.9].map(v => pickRandomMeihuaProfile(null, () => v)))
    expect(seenL).toEqual(new Set(LIUYAO_SOUND_PROFILES))
    expect(seenM).toEqual(new Set(MEIHUA_SOUND_PROFILES))

    // Non-repeating constraint when previous profile is supplied
    for (const prev of LIUYAO_SOUND_PROFILES) {
      for (const v of [0, 0.35, 0.7, 0.99]) {
        expect(pickRandomLiuyaoProfile(prev, () => v)).not.toBe(prev)
      }
    }
    for (const prev of MEIHUA_SOUND_PROFILES) {
      for (const v of [0, 0.35, 0.7, 0.99]) {
        expect(pickRandomMeihuaProfile(prev, () => v)).not.toBe(prev)
      }
    }
  })

  it('gracefully no-ops in Node/SSR and when muted across every profile without throwing', () => {
    for (const p of LIUYAO_SOUND_PROFILES) {
      expect(() => playCoinShake(false, 0.5, p)).not.toThrow()
      expect(() => playCoinShake(true, 0.8, p)).not.toThrow()
      expect(() => playCoinRelease(true, 0.6, p)).not.toThrow()
      expect(() => playCoinImpact(true, 0, 0, p)).not.toThrow()
      expect(() => playCoinImpact(true, 2, 1, p)).not.toThrow()
      expect(() => playYaoSeal(true, false, p)).not.toThrow()
      expect(() => playYaoSeal(true, true, p)).not.toThrow()
    }
    for (const p of MEIHUA_SOUND_PROFILES) {
      expect(() => playMeihuaDialStep(true, 3, 8, p)).not.toThrow()
      expect(() => playMeihuaSettleGlide(true, p)).not.toThrow()
      expect(() => playMeihuaHexagramSeal(true, p)).not.toThrow()
    }
  })

  it('wires CoinCastPanel and MeihuaForm to per-cast random profile selection, modal reverb synthesis, and balanced layouts', () => {
    const coinPanel = readFileSync(
      resolve(__dirname, '../../../app/divination/[type]/forms/fields/CoinCastPanel.tsx'),
      'utf8',
    )
    const meihuaForm = readFileSync(
      resolve(__dirname, '../../../app/divination/[type]/forms/MeihuaForm.tsx'),
      'utf8',
    )
    const castSoundSrc = readFileSync(resolve(__dirname, '../castSound.ts'), 'utf8')

    // Studio acoustic primitives present in castSound.ts (stereo convolution reverb + modal bank + Karplus-Strong Guqin)
    expect(castSoundSrc).toContain('createConvolver')
    expect(castSoundSrc).toContain('triggerModalStrike')
    expect(castSoundSrc).toContain('triggerGuqinPluck')
    expect(castSoundSrc).toContain('triggerJadeChime')
    expect(castSoundSrc).not.toContain('[2640, 3320, 4430, 5280]')

    // LiuYao / IChing coin panel picks a random profile per toss and passes it through every physics beat
    expect(coinPanel).toContain('pickRandomLiuyaoProfile')
    expect(coinPanel).toContain('playCoinShake(soundOnRef.current, charge, activeProfile)')
    expect(coinPanel).toContain('playCoinRelease(soundOnRef.current, charge, profile)')
    expect(coinPanel).toContain('playCoinImpact(soundOnRef.current, i, 0, profile)')
    expect(coinPanel).toContain('playCoinImpact(soundOnRef.current, i, 1, profile)')
    expect(coinPanel).toContain('playYaoSeal(soundOnRef.current, isChanging, profile)')
    expect(coinPanel).not.toContain('playCastTick')
    expect(coinPanel).not.toContain('playCastLand')

    // MeiHua picks a random profile per spin and maintains balanced equal-height layout + completion flow
    expect(meihuaForm).toContain('pickRandomMeihuaProfile')
    expect(meihuaForm).toContain('playMeihuaDialStep(soundOnRef.current, step, SPIN_CADENCE_MS.length, activeProfile)')
    expect(meihuaForm).toContain('playMeihuaSettleGlide(soundOnRef.current, activeProfile)')
    expect(meihuaForm).toContain('playMeihuaHexagramSeal(soundOnRef.current, activeProfile)')
    expect(meihuaForm).not.toContain('playCastTick')
    expect(meihuaForm).not.toContain('playCastLand')
    expect(meihuaForm).toContain('grid grid-cols-1 md:grid-cols-12 gap-5 items-stretch')
    expect(meihuaForm).not.toContain('flex-wrap items-center justify-center gap-5 sm:gap-7')
    expect(meihuaForm).toContain("T(lang, '卦象已成', 'Hexagram Ready')")
    expect(meihuaForm).toContain("T(lang, '重轉', 'Re-spin')")
    expect(meihuaForm).toContain("T(lang, '卦象已成，可點擊下方解卦', 'Hexagram ready — click Cast below')")
  })

  it('exposes all 7 canonical divination service titles and descriptions in DIVINATION_SERVICE_CATALOG', () => {
    expect(DIVINATION_SERVICE_CATALOG.bazi.twName).toBe('八字命理')
    expect(DIVINATION_SERVICE_CATALOG.ziwei.twName).toBe('紫微斗數')
    expect(DIVINATION_SERVICE_CATALOG.liuyao.twName).toBe('六爻占卜')
    expect(DIVINATION_SERVICE_CATALOG.qimen.twName).toBe('奇門遁甲')
    expect(DIVINATION_SERVICE_CATALOG.meihua.twName).toBe('梅花易數')
    expect(DIVINATION_SERVICE_CATALOG.fengshui.twName).toBe('風水佈局')
    expect(DIVINATION_SERVICE_CATALOG.iching.twName).toBe('易經占卜')
  })
})
