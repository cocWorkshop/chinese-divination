/**
 * Cryptographically secure randomness primitives for divination casting.
 *
 * Uses Web Crypto API (`crypto.getRandomValues`) exclusively — never `Math.random()`
 * and never hardcoded results — with rejection sampling to guarantee zero modulo bias.
 */

export type CoinFace = 2 | 3 // 2 = Yin (字 / Heads), 3 = Yang (背 / Tails)

function getCrypto(): Crypto {
  const c = globalThis.crypto
  if (!c || typeof c.getRandomValues !== 'function') {
    throw new Error('Cryptographically secure random source (crypto.getRandomValues) is unavailable.')
  }
  return c
}

/**
 * Toss three fair coins using 3 independent 32-bit CSPRNG values, optionally
 * XOR-mixed with physical user interaction entropy (e.g. sub-millisecond press
 * duration + pointer coordinates).
 *
 * XORing a uniformly random independent bit with any arbitrary bit preserves
 * exact 50% / 50% fairness for each coin, yielding exact traditional probabilities:
 * - 6 (Old Yin,  changing): 1/8 = 12.5%
 * - 7 (Young Yang):         3/8 = 37.5%
 * - 8 (Young Yin):          3/8 = 37.5%
 * - 9 (Old Yang, changing): 1/8 = 12.5%
 */
export function tossFairCoins(entropySeed = 0): [CoinFace, CoinFace, CoinFace] {
  const buf = new Uint32Array(3)
  getCrypto().getRandomValues(buf)
  const mixedSeed = Number.isFinite(entropySeed) ? (Math.floor(Math.abs(entropySeed) * 1000) >>> 0) : 0

  const face = (i: number): CoinFace => {
    const bit = (buf[i] ^ (mixedSeed >>> i)) & 1
    return bit === 0 ? 2 : 3
  }

  return [face(0), face(1), face(2)]
}

/**
 * Generate a uniformly distributed integer in `[min, max]` (inclusive) using
 * CSPRNG + rejection sampling to eliminate modulo bias completely.
 */
export function cryptoUniformInt(min: number, max: number): number {
  const lo = Math.ceil(min)
  const hi = Math.floor(max)
  if (!Number.isFinite(lo) || !Number.isFinite(hi) || lo > hi) {
    throw new RangeError(`Invalid integer range: [${min}, ${max}]`)
  }
  const range = hi - lo + 1
  if (range === 1) return lo
  if (range > 0x100000000) {
    throw new RangeError(`Range too large for 32-bit CSPRNG: ${range}`)
  }

  const limit = Math.floor(0x100000000 / range) * range
  const buf = new Uint32Array(1)
  const cryptoApi = getCrypto()

  let val = 0
  do {
    cryptoApi.getRandomValues(buf)
    val = buf[0]
  } while (val >= limit)

  return lo + (val % range)
}
