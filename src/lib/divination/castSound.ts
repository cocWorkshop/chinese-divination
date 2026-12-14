/**
 * Subtle Web Audio synthesizer for bronze coin shake ticks and landing chimes.
 * Zero external audio assets; gracefully no-ops when Web Audio is unavailable.
 */

let sharedCtx: AudioContext | null = null
let tickCursor = 0

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null
  const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
  if (!Ctx) return null
  if (!sharedCtx) sharedCtx = new Ctx()
  if (sharedCtx.state === 'suspended') {
    sharedCtx.resume().catch(() => {})
  }
  return sharedCtx
}

const RATTLE_OFFSETS = [0, 140, 290, 90, 380, 210, 450, 170]
const LAND_OFFSETS = [0, 45, 22, 68]

export function playCastTick(enabled: boolean): void {
  if (!enabled) return
  try {
    const ac = getAudioContext()
    if (!ac) return
    const now = ac.currentTime
    const osc = ac.createOscillator()
    const gain = ac.createGain()
    const offset = RATTLE_OFFSETS[tickCursor++ % RATTLE_OFFSETS.length]
    osc.type = 'triangle'
    osc.frequency.setValueAtTime(1760 + offset, now)
    gain.gain.setValueAtTime(0.0001, now)
    gain.gain.exponentialRampToValueAtTime(0.014, now + 0.005)
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.045)
    osc.connect(gain).connect(ac.destination)
    osc.start(now)
    osc.stop(now + 0.05)
  } catch {
    // Non-fatal if browser blocks autoplay
  }
}

export function playCastLand(enabled: boolean, isHighlight: boolean): void {
  if (!enabled) return
  try {
    const ac = getAudioContext()
    if (!ac) return
    const now = ac.currentTime
    const freqs = isHighlight ? [2640, 3320, 4430, 5280] : [2380, 3040, 3920]
    freqs.forEach((baseFreq, idx) => {
      const osc = ac.createOscillator()
      const gain = ac.createGain()
      const t = now + idx * 0.045
      osc.type = 'sine'
      osc.frequency.setValueAtTime(baseFreq + LAND_OFFSETS[idx % LAND_OFFSETS.length], t)
      gain.gain.setValueAtTime(0.0001, t)
      gain.gain.exponentialRampToValueAtTime(isHighlight ? 0.036 : 0.025, t + 0.008)
      gain.gain.exponentialRampToValueAtTime(0.0001, t + (isHighlight ? 0.34 : 0.20))
      osc.connect(gain).connect(ac.destination)
      osc.start(t)
      osc.stop(t + 0.36)
    })
  } catch {
    // Non-fatal
  }
}
