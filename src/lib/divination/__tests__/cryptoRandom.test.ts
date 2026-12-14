import { describe, it, expect, vi, afterEach } from 'vitest'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { tossFairCoins, cryptoUniformInt } from '../cryptoRandom'
import { computeMeihuaPreview, CONGENITAL_BAGUA } from '../meihuaPreview'
import { calculateMeihuaByNumbers } from '../../meihuaCalculator'

afterEach(() => {
  vi.restoreAllMocks()
})

describe('CSPRNG divination randomness (cryptoRandom.ts)', () => {
  it('tossFairCoins invokes crypto.getRandomValues and produces valid 2|3 triples', () => {
    const spy = vi.spyOn(globalThis.crypto, 'getRandomValues')
    const coins = tossFairCoins(123.456)
    expect(spy).toHaveBeenCalledTimes(1)
    expect(coins).toHaveLength(3)
    for (const face of coins) {
      expect([2, 3]).toContain(face)
    }
  })

  it('tossFairCoins preserves exact traditional 12.5% / 37.5% / 37.5% / 12.5% distribution', () => {
    const counts: Record<number, number> = { 6: 0, 7: 0, 8: 0, 9: 0 }
    const N = 16000
    for (let i = 0; i < N; i++) {
      const coins = tossFairCoins(i * 1.37)
      const sum = coins[0] + coins[1] + coins[2]
      counts[sum]++
    }
    // 4-sigma tolerance bounds for N = 16000
    expect(counts[6] / N).toBeGreaterThan(0.11)
    expect(counts[6] / N).toBeLessThan(0.14)
    expect(counts[9] / N).toBeGreaterThan(0.11)
    expect(counts[9] / N).toBeLessThan(0.14)
    expect(counts[7] / N).toBeGreaterThan(0.355)
    expect(counts[7] / N).toBeLessThan(0.395)
    expect(counts[8] / N).toBeGreaterThan(0.355)
    expect(counts[8] / N).toBeLessThan(0.395)
  })

  it('cryptoUniformInt uses rejection sampling to eliminate modulo bias', () => {
    // For range 99, limit = floor(2^32 / 99) * 99 = 4294967289.
    // Values >= 4294967289 (e.g. 0xFFFFFFFF = 4294967295) MUST be rejected and retried.
    let call = 0
    vi.spyOn(globalThis.crypto, 'getRandomValues').mockImplementation(<T extends ArrayBufferView | null>(arr: T): T => {
      const u32 = arr as unknown as Uint32Array
      call++
      if (call === 1) {
        u32[0] = 0xffffffff // in biased tail -> must be rejected
      } else {
        u32[0] = 99 * 5 + 41 // valid -> 41 + 1 = 42
      }
      return arr
    })

    const result = cryptoUniformInt(1, 99)
    expect(call).toBe(2)
    expect(result).toBe(42)
  })

  it('cryptoUniformInt stays strictly within bounds and distributes evenly across 1..99', () => {
    const N = 9900
    const buckets = new Array(99).fill(0)
    for (let i = 0; i < N; i++) {
      const v = cryptoUniformInt(1, 99)
      expect(v).toBeGreaterThanOrEqual(1)
      expect(v).toBeLessThanOrEqual(99)
      buckets[v - 1]++
    }
    // Every single integer 1..99 should be hit at least 55 times out of expected 100
    for (const c of buckets) {
      expect(c).toBeGreaterThan(55)
      expect(c).toBeLessThan(150)
    }
  })

  it('rejects invalid ranges in cryptoUniformInt', () => {
    expect(() => cryptoUniformInt(10, 5)).toThrow(RangeError)
    expect(cryptoUniformInt(7, 7)).toBe(7)
  })
})

describe('MeiHua live preview math parity with backend calculator', () => {
  it('matches calculateMeihuaByNumbers across all 64 trigram pairs and changing lines', () => {
    expect(CONGENITAL_BAGUA).toHaveLength(8)
    for (let n1 = 1; n1 <= 16; n1++) {
      for (let n2 = 1; n2 <= 8; n2++) {
        const preview = computeMeihuaPreview(n1, n2)
        const backend = calculateMeihuaByNumbers(n1, n2)
        expect(preview.upper.idx).toBe(backend.upperNum)
        expect(preview.lower.idx).toBe(backend.lowerNum)
        expect(preview.changingLine).toBe(backend.changingLine)
        expect(preview.lines).toEqual(backend.benGua.lines)
        expect(preview.upper.symbol).toBe(backend.benGua.upper.symbol)
        expect(preview.lower.symbol).toBe(backend.benGua.lower.symbol)
      }
    }
  })
})

describe('Casting forms randomness & UI regression guard', () => {
  const coinPanelPath = resolve(__dirname, '../../../app/divination/[type]/forms/fields/CoinCastPanel.tsx')
  const meihuaFormPath = resolve(__dirname, '../../../app/divination/[type]/forms/MeihuaForm.tsx')

  it('CoinCastPanel uses CSPRNG tossFairCoins (no Math.random) and omits one-click auto-cast', () => {
    const src = readFileSync(coinPanelPath, 'utf8')
    expect(src).toContain('tossFairCoins')
    expect(src).not.toContain('Math.random')
    expect(src).not.toContain('一鍵連擲')
    expect(src).not.toContain('一键连掷')
  })

  it('MeihuaForm uses CSPRNG cryptoUniformInt (no Math.random)', () => {
    const src = readFileSync(meihuaFormPath, 'utf8')
    expect(src).toContain('cryptoUniformInt')
    expect(src).not.toContain('Math.random')
  })
})
