'use client'

import { useState, useRef, useEffect, useCallback, type ReactNode, type PointerEvent, type KeyboardEvent } from 'react'
import { useDivination } from '../../DivinationContext'
import { T } from '../../constants'
import { haptics } from '@/lib/native'
import { tossFairCoins, type CoinFace } from '@/lib/divination/cryptoRandom'
import {
  pickRandomLiuyaoProfile,
  playCoinShake,
  playCoinRelease,
  playCoinImpact,
  playYaoSeal,
  type LiuyaoSoundProfile,
} from '@/lib/divination/castSound'

interface CoinCastPanelProps {
  /** Which form field stores the cast lines (JSON string). */
  field: 'ichingLines' | 'liuyaoLines'
  title: ReactNode
  intro?: ReactNode
  /** Footer content shown once all six lines are cast. */
  completeBox?: ReactNode
  /** Whether to show the reset button, given line count + current line. */
  showReset: (linesLen: number, currentLine: number) => boolean
  resetLabel: string
  onReset: () => void
  resetClassName?: string
}

interface CastLine {
  coins: number[]
  value: number
}

const YAO_ZH = ['初爻', '二爻', '三爻', '四爻', '五爻', '上爻'] as const
const YAO_EN = ['1st', '2nd', '3rd', '4th', '5th', '6th'] as const

const VALUE_META: Record<number, { zh: string; en: string; changing: boolean; yang: boolean }> = {
  6: { zh: '老陰 ✕', en: 'Old Yin ✕', changing: true, yang: false },
  7: { zh: '少陽', en: 'Young Yang', changing: false, yang: true },
  8: { zh: '少陰', en: 'Young Yin', changing: false, yang: false },
  9: { zh: '老陽 ✕', en: 'Old Yang ✕', changing: true, yang: true },
}

const CHARGE_CIRCUMFERENCE = 597

function parseCastLines(raw: string | undefined): CastLine[] {
  if (!raw) return []
  try {
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

/**
 * Interactive 3D three-coin casting panel (Direction B Pro):
 * Hold to charge kinetic orbital shake -> release for true double-sided 3D
 * ballistic flip & bounce -> CSPRNG (`crypto.getRandomValues`) with physical
 * hold-duration XOR entropy -> bottom-to-top 6-line hexagram forging.
 */
export default function CoinCastPanel({
  field,
  title,
  showReset,
  resetLabel,
  onReset,
}: CoinCastPanelProps) {
  const { form, setField, lang } = useDivination()

  const lines = parseCastLines(form[field])
  const currentLine = lines.length
  const linesRef = useRef(lines)
  linesRef.current = lines

  const [isHolding, setIsHolding] = useState(false)
  const [isTossing, setIsTossing] = useState(false)
  const [soundOn, setSoundOn] = useState(true)
  const [justLandedIdx, setJustLandedIdx] = useState<number>(-1)
  const [rippleState, setRippleState] = useState<{ seq: number; changing: boolean }>({ seq: 0, changing: false })

  const soundOnRef = useRef(soundOn)
  soundOnRef.current = soundOn

  const isHoldingRef = useRef(false)
  const isTossingRef = useRef(false)
  const holdStartMsRef = useRef(0)
  const holdRafRef = useRef<number | null>(null)
  const tossRafRef = useRef<number | null>(null)
  const tickTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const sealTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const soundProfileRef = useRef<LiuyaoSoundProfile | null>(null)
  const coinAnglesRef = useRef<[number, number, number]>([0, 180, 0])

  const chargeArcRef = useRef<SVGCircleElement | null>(null)
  const sparksLayerRef = useRef<HTMLDivElement | null>(null)
  const coinBodyRefs = useRef<(HTMLDivElement | null)[]>([null, null, null])
  const coinShadowRefs = useRef<(HTMLDivElement | null)[]>([null, null, null])

  const setChargeArc = useCallback((pct: number) => {
    const arc = chargeArcRef.current
    if (!arc) return
    arc.style.strokeDashoffset = String(CHARGE_CIRCUMFERENCE * (1 - pct))
  }, [])

  const applyCoinRestPose = useCallback((idx: number, angleX: number, tiltZ = 0) => {
    const el = coinBodyRefs.current[idx]
    if (el) {
      el.style.transition = 'none'
      el.style.transform = `translate3d(0, 0, 0) rotateX(${angleX}deg) rotateZ(${tiltZ}deg)`
    }
    const sh = coinShadowRefs.current[idx]
    if (sh) {
      sh.style.transform = 'translateX(-50%) scale(1)'
      sh.style.opacity = '0.6'
    }
  }, [])

  const stopHoldVisuals = useCallback(() => {
    isHoldingRef.current = false
    setIsHolding(false)
    if (holdRafRef.current !== null) {
      cancelAnimationFrame(holdRafRef.current)
      holdRafRef.current = null
    }
    if (tickTimerRef.current !== null) {
      clearTimeout(tickTimerRef.current)
      tickTimerRef.current = null
    }
    setChargeArc(0)
  }, [setChargeArc])

  const spawnSparks = useCallback((count: number, radius: number) => {
    const layer = sparksLayerRef.current
    if (!layer) return
    const rect = layer.getBoundingClientRect()
    const cx = rect.width / 2
    const cy = rect.height * 0.46
    for (let i = 0; i < count; i++) {
      const sp = document.createElement('span')
      sp.className = 'xj-spark'
      const jitter = ((i * 7) % 11) / 11 - 0.5
      const ang = (Math.PI * 2 * i) / count + jitter * 0.35
      const dist = radius * (0.6 + (((i * 5) % 9) / 9) * 0.6)
      sp.style.left = `${cx}px`
      sp.style.top = `${cy}px`
      sp.style.setProperty('--dx', `${(Math.cos(ang) * dist).toFixed(1)}px`)
      sp.style.setProperty('--dy', `${(Math.sin(ang) * dist).toFixed(1)}px`)
      layer.appendChild(sp)
      window.setTimeout(() => sp.remove(), 750)
    }
  }, [])

  // Sync resting coin faces on mount or external reset/draft restore
  useEffect(() => {
    if (isTossingRef.current || isHoldingRef.current) return
    const last = lines[lines.length - 1]
    const nextAngles: [number, number, number] = last && last.coins.length === 3
      ? [last.coins[0] === 3 ? 0 : 180, last.coins[1] === 3 ? 0 : 180, last.coins[2] === 3 ? 0 : 180]
      : [0, 180, 0]
    coinAnglesRef.current = nextAngles
    nextAngles.forEach((ang, idx) => applyCoinRestPose(idx, ang, 0))
  }, [lines.length, applyCoinRestPose]) // eslint-disable-line react-hooks/exhaustive-deps

  // Cleanup animation frames & timers on unmount
  useEffect(() => {
    return () => {
      if (holdRafRef.current !== null) cancelAnimationFrame(holdRafRef.current)
      if (tossRafRef.current !== null) cancelAnimationFrame(tossRafRef.current)
      if (tickTimerRef.current !== null) clearTimeout(tickTimerRef.current)
      if (sealTimerRef.current !== null) clearTimeout(sealTimerRef.current)
    }
  }, [])

  const executeBallisticToss = useCallback((charge: number, entropySeed: number, profile: LiuyaoSoundProfile) => {
    if (isTossingRef.current || linesRef.current.length >= 6) return
    isTossingRef.current = true
    setIsTossing(true)
    haptics.diceToss()

    const coins: [CoinFace, CoinFace, CoinFace] = tossFairCoins(entropySeed)
    const value = coins[0] + coins[1] + coins[2]
    const isChanging = value === 6 || value === 9

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches

    const finalize = () => {
      coins.forEach((c, i) => {
        const restAngle = c === 3 ? 0 : 180
        coinAnglesRef.current[i] = restAngle
        const tilts = [-5, 2, 4]
        applyCoinRestPose(i, restAngle, tilts[i])
      })
      const nextIdx = linesRef.current.length
      const nextLines = [...linesRef.current, { coins: [...coins], value }]
      setField(field, JSON.stringify(nextLines))
      setJustLandedIdx(nextIdx)
      isTossingRef.current = false
      setIsTossing(false)
    }

    if (prefersReducedMotion) {
      playCoinImpact(soundOnRef.current, 0, 0, profile)
      playYaoSeal(soundOnRef.current, isChanging, profile)
      finalize()
      return
    }

    // Soft upward release breath as the three bronze coins leave the palms
    playCoinRelease(soundOnRef.current, charge, profile)

    const totalDur = 760
    const peakLift = 72 + charge * 46
    const spreads = [-18, 0, 18]
    const delays = [0, 55, 105]
    const finalTilts = [-5, 2, 4]
    const startAngles = [...coinAnglesRef.current]
    const targetAngles = coins.map((c, i) => {
      const spins = 3 + (i === 1 ? 1 : 0) + (charge > 0.65 ? 1 : 0)
      const base = Math.ceil(startAngles[i] / 360) * 360 + spins * 360
      return c === 3 ? base : base + 180
    })

    const t0 = performance.now()
    const primaryHit = [false, false, false]
    const settleHit = [false, false, false]
    let rippleTriggered = false

    const stepFrame = (now: number) => {
      let allDone = true
      for (let i = 0; i < 3; i++) {
        const localT = Math.max(0, (now - t0 - delays[i]) / (totalDur - delays[i]))
        const p = Math.min(1, localT)
        if (p < 1) allDone = false

        let y = 0
        let shScale = 1
        if (p < 0.76) {
          const u = p / 0.76
          y = -4 * peakLift * u * (1 - u)
          shScale = 1 - 0.55 * Math.sin(u * Math.PI)
        } else {
          const b = (p - 0.76) / 0.24
          y = -13 * Math.sin(b * Math.PI) * (1 - b * 0.4)
          shScale = 1 - 0.14 * Math.sin(b * Math.PI)
        }

        // Sync individual antique bronze coin sound to each coin's physical touchdown & settle bounce
        if (!primaryHit[i] && p >= 0.76) {
          primaryHit[i] = true
          playCoinImpact(soundOnRef.current, i, 0, profile)
          if (!rippleTriggered) {
            rippleTriggered = true
            setRippleState(prev => ({ seq: prev.seq + 1, changing: isChanging }))
            spawnSparks(isChanging ? 18 : 9, isChanging ? 115 : 75)
          }
        }
        if (!settleHit[i] && p >= 0.96) {
          settleHit[i] = true
          playCoinImpact(soundOnRef.current, i, 1, profile)
        }

        const x = spreads[i] * Math.sin(p * Math.PI) * (1 - p * 0.7)
        const easeOut = 1 - Math.pow(1 - p, 2.4)
        const rx = startAngles[i] + (targetAngles[i] - startAngles[i]) * easeOut
        const ry = Math.sin(p * Math.PI) * (i === 0 ? 28 : i === 2 ? -28 : 16)
        const rz = finalTilts[i] * p + Math.sin(p * Math.PI * 2) * (1 - p) * 14

        const body = coinBodyRefs.current[i]
        if (body) {
          body.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) rotateX(${rx.toFixed(1)}deg) rotateY(${ry.toFixed(1)}deg) rotateZ(${rz.toFixed(1)}deg)`
        }
        const sh = coinShadowRefs.current[i]
        if (sh) {
          sh.style.transform = `translateX(-50%) scale(${shScale.toFixed(2)})`
          sh.style.opacity = String((0.25 + shScale * 0.35).toFixed(2))
        }
      }

      if (!allDone) {
        tossRafRef.current = requestAnimationFrame(stepFrame)
      } else {
        tossRafRef.current = null
        finalize()
        // Solemn bronze temple chime / bell blooms gently as the forged Yao line appears
        if (sealTimerRef.current !== null) clearTimeout(sealTimerRef.current)
        sealTimerRef.current = setTimeout(() => {
          playYaoSeal(soundOnRef.current, isChanging, profile)
          sealTimerRef.current = null
        }, 70)
      }
    }

    tossRafRef.current = requestAnimationFrame(stepFrame)
  }, [applyCoinRestPose, field, setField, spawnSparks])

  const startHold = useCallback((e?: PointerEvent<HTMLElement>) => {
    if (e) {
      e.preventDefault()
      try { e.currentTarget.setPointerCapture(e.pointerId) } catch { /* ignore */ }
    }
    if (isTossingRef.current || isHoldingRef.current || linesRef.current.length >= 6) return
    isHoldingRef.current = true
    setIsHolding(true)
    holdStartMsRef.current = performance.now()
    // Randomly select one of the 4 LiuYao acoustic profiles for this toss (non-repeating)
    const activeProfile = pickRandomLiuyaoProfile(soundProfileRef.current)
    soundProfileRef.current = activeProfile

    const animateHold = () => {
      if (!isHoldingRef.current) return
      const elapsed = performance.now() - holdStartMsRef.current
      const charge = Math.min(1, elapsed / 950)
      setChargeArc(charge)
      const speed = 0.016 + charge * 0.022
      const amp = 4 + charge * 8
      for (let i = 0; i < 3; i++) {
        const t = elapsed * speed + i * 2.1
        const dx = Math.cos(t * 1.3) * amp
        const dy = Math.sin(t * 1.9) * (amp * 0.85) - 6 - charge * 8
        const rz = Math.sin(t * 1.6) * (10 + charge * 12)
        const rx = coinAnglesRef.current[i] + Math.sin(t) * (18 + charge * 25)
        const el = coinBodyRefs.current[i]
        if (el) {
          el.style.transition = 'none'
          el.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0) rotateX(${rx.toFixed(1)}deg) rotateZ(${rz.toFixed(1)}deg)`
        }
      }
      holdRafRef.current = requestAnimationFrame(animateHold)
    }

    holdRafRef.current = requestAnimationFrame(animateHold)
    // Organic cupped-palm bronze shake cadence (accelerates gently as charge rises)
    const shakeJitter = [0, 24, -14, 28, -10] as const
    let shakeStep = 0
    const scheduleNextShake = () => {
      if (!isHoldingRef.current) return
      const elapsed = performance.now() - holdStartMsRef.current
      const charge = Math.min(1, elapsed / 950)
      playCoinShake(soundOnRef.current, charge, activeProfile)
      const baseGap = 178 - charge * 42
      const nextDelay = Math.max(110, baseGap + shakeJitter[shakeStep++ % shakeJitter.length])
      tickTimerRef.current = setTimeout(scheduleNextShake, nextDelay)
    }
    scheduleNextShake()
  }, [setChargeArc])

  const releaseHold = useCallback((e?: PointerEvent<HTMLElement>) => {
    if (!isHoldingRef.current) return
    const durationMs = performance.now() - holdStartMsRef.current
    const charge = Math.min(1, Math.max(0.2, durationMs / 950))
    const ptrEntropy = e ? (e.clientX * 13 + e.clientY * 7) : 0
    const activeProfile = soundProfileRef.current ?? pickRandomLiuyaoProfile(null)
    stopHoldVisuals()
    executeBallisticToss(charge, durationMs + ptrEntropy, activeProfile)
  }, [executeBallisticToss, stopHoldVisuals])

  const cancelHold = useCallback(() => {
    if (!isHoldingRef.current) return
    stopHoldVisuals()
    coinAnglesRef.current.forEach((ang, i) => applyCoinRestPose(i, ang, 0))
  }, [applyCoinRestPose, stopHoldVisuals])

  const handleKeyDown = useCallback((e: KeyboardEvent<HTMLElement>) => {
    if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) {
      e.preventDefault()
      startHold()
    }
  }, [startHold])

  const handleKeyUp = useCallback((e: KeyboardEvent<HTMLElement>) => {
    if (e.key === ' ' || e.key === 'Enter') {
      e.preventDefault()
      releaseHold()
    }
  }, [releaseHold])

  const handleReset = () => {
    stopHoldVisuals()
    if (tossRafRef.current !== null) {
      cancelAnimationFrame(tossRafRef.current)
      tossRafRef.current = null
    }
    if (sealTimerRef.current !== null) {
      clearTimeout(sealTimerRef.current)
      sealTimerRef.current = null
    }
    isTossingRef.current = false
    setIsTossing(false)
    setJustLandedIdx(-1)
    onReset()
  }

  const lastLine = lines.length > 0 ? lines[lines.length - 1] : null
  const lastMeta = lastLine ? VALUE_META[lastLine.value] : null
  const isComplete = currentLine >= 6

  return (
    <div className="pt-4 border-t border-gold/15 space-y-3.5">
      <div className="text-gold text-xs sm:text-sm font-serif font-medium tracking-wider flex items-center gap-1.5">
        {title}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-stretch">
        {/* Left: Hold-to-Shake 3D Coin Stage */}
        <div
          className={`md:col-span-7 xj-cast-stage relative rounded-2xl p-4 sm:p-5 flex flex-col items-center justify-between min-h-[340px] overflow-hidden select-none touch-none ${
            isHolding ? 'is-shaking' : ''
          }`}
        >
          <div ref={sparksLayerRef} className="absolute inset-0 pointer-events-none z-[2] overflow-hidden" />

          {/* Top Bar */}
          <div className="w-full flex items-center justify-between z-[4]">
            <span className="font-serif text-gold text-sm font-semibold tracking-wider">
              {isComplete
                ? T(lang, '六爻已成', 'Complete')
                : T(lang, YAO_ZH[currentLine], YAO_EN[currentLine])}
            </span>
            <button
              type="button"
              onClick={() => setSoundOn(s => !s)}
              className="px-2.5 py-1 rounded-full text-[11px] border border-gold/20 bg-surface/50 text-foreground/65 hover:text-gold hover:border-gold/40 transition-colors cursor-pointer"
            >
              {soundOn ? T(lang, '有聲', 'Sound') : T(lang, '靜音', 'Muted')}
            </button>
          </div>

          {/* Interactive Halo + True 2-Sided 3D Coins */}
          <div
            role="button"
            tabIndex={isComplete ? -1 : 0}
            aria-label={
              isComplete
                ? T(lang, '六爻已成', 'Six lines cast')
                : T(lang, `按住起${YAO_ZH[currentLine]}`, `Hold to cast ${YAO_EN[currentLine]} line`)
            }
            onPointerDown={startHold}
            onPointerUp={releaseHold}
            onPointerCancel={cancelHold}
            onKeyDown={handleKeyDown}
            onKeyUp={handleKeyUp}
            className={`relative w-[264px] h-[184px] flex items-center justify-center z-[3] outline-none ${
              isComplete ? 'cursor-default' : 'cursor-pointer'
            }`}
          >
            <div className="xj-charge-aura absolute w-[170px] h-[170px] rounded-full pointer-events-none" />
            {rippleState.seq > 0 && (
              <div
                key={rippleState.seq}
                className={`xj-ripple absolute w-[150px] h-[150px] rounded-full pointer-events-none ${
                  rippleState.changing ? 'is-burst-changing' : 'is-burst'
                }`}
              />
            )}

            <svg
              className="absolute w-[224px] h-[224px] top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 -rotate-90 pointer-events-none"
              viewBox="0 0 226 226"
              aria-hidden="true"
            >
              <circle className="xj-charge-track" cx="113" cy="113" r="95" />
              <circle className="xj-charge-inner" cx="113" cy="113" r="76" />
              <circle
                ref={chargeArcRef}
                className="xj-charge-arc"
                cx="113"
                cy="113"
                r="95"
                style={{ strokeDashoffset: CHARGE_CIRCUMFERENCE }}
              />
            </svg>

            <div className="xj-coins-row relative flex items-center justify-center gap-5 z-[3]">
              {[0, 1, 2].map(idx => (
                <div key={idx} className="xj-coin-unit relative w-[66px] h-[66px]">
                  <div
                    ref={el => { coinBodyRefs.current[idx] = el }}
                    className="xj-coin-body relative w-[66px] h-[66px]"
                  >
                    <div className="xj-coin-side xj-coin-yang">
                      <span className="absolute top-1.5 font-serif text-[11px] font-bold pointer-events-none">
                        {T(lang, '背', 'T')}
                      </span>
                      <div className="xj-coin-hole" />
                      <span className="absolute bottom-1 font-serif text-[9.5px] font-semibold opacity-75 pointer-events-none">
                        {T(lang, '陽', 'Yang')}
                      </span>
                    </div>
                    <div className="xj-coin-side xj-coin-yin">
                      <span className="absolute top-1.5 font-serif text-[11px] font-bold pointer-events-none">
                        {T(lang, '字', 'H')}
                      </span>
                      <div className="xj-coin-hole" />
                      <span className="absolute bottom-1 font-serif text-[9.5px] font-semibold opacity-75 pointer-events-none">
                        {T(lang, '陰', 'Yin')}
                      </span>
                    </div>
                  </div>
                  <div
                    ref={el => { coinShadowRefs.current[idx] = el }}
                    className="xj-coin-shadow absolute -bottom-3.5 left-1/2 -translate-x-1/2 w-[48px] h-[10px] rounded-full pointer-events-none"
                  />
                </div>
              ))}
            </div>
          </div>

          {/* Readout */}
          <div className="min-h-[24px] text-xs font-serif text-foreground/80 flex items-center gap-2 z-[4]">
            {lastLine && lastMeta ? (
              <>
                <strong className="text-gold font-semibold">
                  {T(lang, YAO_ZH[lines.length - 1], YAO_EN[lines.length - 1])}
                </strong>
                <span className="text-foreground/50">·</span>
                <span>
                  {lastLine.coins.map(c => (c === 3 ? T(lang, '背', 'T') : T(lang, '字', 'H'))).join(' ')}
                </span>
                <span className="text-foreground/50">→</span>
                <strong className="text-gold font-semibold">
                  {T(lang, lastMeta.zh, lastMeta.en)}
                </strong>
                {lastMeta.changing && (
                  <span className="text-[11px] px-1.5 py-0.5 rounded-full bg-amber-500/15 border border-amber-500/40 text-amber-600 dark:text-amber-400">
                    {T(lang, '動', 'Moving')}
                  </span>
                )}
              </>
            ) : (
              <span className="text-foreground/60">
                {T(lang, '長按蓄力，鬆手成爻', 'Hold to charge, release to cast')}
              </span>
            )}
          </div>

          {/* Stage Actions (No Auto-Cast) */}
          <div className="w-full flex items-center gap-2.5 mt-2 z-[4]">
            <button
              type="button"
              disabled={isComplete || isTossing}
              onPointerDown={startHold}
              onPointerUp={releaseHold}
              onPointerCancel={cancelHold}
              onKeyDown={handleKeyDown}
              onKeyUp={handleKeyUp}
              className="flex-1 min-h-[44px] px-4 py-2.5 rounded-xl font-serif text-sm font-semibold tracking-wider bg-[#261a0b] text-[#faf8f0] dark:bg-gold dark:text-[#191205] hover:opacity-90 active:scale-[0.98] disabled:opacity-45 disabled:cursor-default transition-all cursor-pointer"
            >
              {isComplete
                ? T(lang, '六爻已成', 'Six Lines Cast')
                : isHolding
                  ? T(lang, '鬆手落爻', 'Release to Cast')
                  : T(lang, `按住起${YAO_ZH[currentLine]}`, `Hold · ${YAO_EN[currentLine]}`)}
            </button>
            {showReset(lines.length, currentLine) && (
              <button
                type="button"
                onClick={handleReset}
                className="min-h-[44px] px-3.5 py-2.5 rounded-xl text-xs border border-gold/20 text-foreground/65 hover:text-gold hover:border-gold/40 transition-colors whitespace-nowrap cursor-pointer"
              >
                {resetLabel}
              </button>
            )}
          </div>
        </div>

        {/* Right: Live 6-Line Tower (Top = 6th Line, Bottom = 1st Line) */}
        <div className="md:col-span-5 flex flex-col justify-between gap-2">
          <div className="flex items-center justify-between text-xs text-foreground/60 mb-1">
            <span>{T(lang, '六爻', 'Six Lines')}</span>
            <span className="font-mono text-gold font-semibold">{currentLine} / 6</span>
          </div>

          <div className="flex flex-col gap-2 flex-1 justify-center">
            {[5, 4, 3, 2, 1, 0].map(i => {
              const line = lines[i]
              const isNext = i === currentLine
              const meta = line ? VALUE_META[line.value] : null
              const isJustLanded = i === justLandedIdx

              return (
                <div
                  key={i}
                  className={`grid grid-cols-[36px_1fr_72px] items-center gap-2.5 px-3 py-2 rounded-xl border transition-all ${
                    meta?.changing
                      ? 'border-amber-500/40 bg-amber-500/10'
                      : line
                        ? 'border-gold/15 bg-surface/80'
                        : isNext
                          ? 'border-gold/35 bg-gold/10'
                          : 'border-transparent bg-surface/40'
                  }`}
                >
                  <span
                    className={`font-serif text-xs ${
                      line || isNext ? 'text-foreground' : 'text-foreground/45'
                    }`}
                  >
                    {T(lang, YAO_ZH[i], YAO_EN[i])}
                  </span>

                  <div className="flex items-center h-3.5">
                    {!meta ? (
                      <div
                        className={`w-full border-t border-dashed ${
                          isNext ? 'border-gold/70' : 'border-gold/20'
                        }`}
                      />
                    ) : meta.yang ? (
                      <div
                        className={`w-full h-2 rounded-sm ${
                          meta.changing
                            ? 'bg-gold shadow-[0_0_10px_rgba(224,184,101,0.4)]'
                            : 'bg-foreground/85'
                        } ${isJustLanded ? 'xj-forge-bar' : ''}`}
                      />
                    ) : (
                      <div className={`w-full flex gap-3 ${isJustLanded ? 'xj-forge-bar' : ''}`}>
                        <span
                          className={`flex-1 h-2 rounded-sm ${
                            meta.changing
                              ? 'bg-gold shadow-[0_0_10px_rgba(224,184,101,0.4)]'
                              : 'bg-foreground/85'
                          }`}
                        />
                        <span
                          className={`flex-1 h-2 rounded-sm ${
                            meta.changing
                              ? 'bg-gold shadow-[0_0_10px_rgba(224,184,101,0.4)]'
                              : 'bg-foreground/85'
                          }`}
                        />
                      </div>
                    )}
                  </div>

                  <span
                    className={`text-right text-[11px] whitespace-nowrap ${
                      meta?.changing
                        ? 'text-amber-600 dark:text-amber-400 font-semibold'
                        : 'text-foreground/60'
                    }`}
                  >
                    {meta
                      ? T(lang, meta.zh, meta.en)
                      : isNext
                        ? T(lang, '待擲', 'Next')
                        : '—'}
                  </span>
                </div>
              )
            })}
          </div>

          {isComplete && (
            <div className="mt-1 px-3.5 py-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-700 dark:text-emerald-400 font-serif text-xs font-medium flex items-center justify-center">
              <span>✦ {T(lang, '六爻已成', 'Six Lines Complete')}</span>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
