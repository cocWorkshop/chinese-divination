'use client'

import { useEffect, useRef } from 'react'
import {
  BIG_DIPPER,
  CELESTIAL_DRIFT_DEG_PER_SEC,
  ECLIPTIC_MANSIONS,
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
  type CelestialRitualPayload,
  type MeteorSpec,
  type MeteorTint,
} from '@/lib/celestialSky'
import { subscribe } from '@/lib/events'

interface SkyPalette {
  goldPalette: readonly [number, number, number][]
  pearlPalette: readonly [number, number, number][]
  antares: readonly [number, number, number]
  vega: readonly [number, number, number]
  lineColor: string
  goldHiRGB: string
  pearlRGB: string
  antaresRGB: string
  vegaRGB: string
  vermillionRGB: string
  lineAlpha: number
  eclipticAlpha: number
  ringAlpha: number
  labelColor: string
}

// Dark Mode: Obsidian Xuan-Ink (松煙玄墨近黑)
const DARK_PALETTE: SkyPalette = {
  goldPalette: [[224, 184, 101], [242, 212, 145], [198, 152, 72]],
  pearlPalette: [[242, 239, 230], [218, 226, 238]],
  antares: [228, 118, 92],
  vega: [195, 220, 245],
  lineColor: '224, 184, 101',
  goldHiRGB: '252, 228, 166',
  pearlRGB: '242, 239, 230',
  antaresRGB: '232, 118, 92',
  vegaRGB: '195, 222, 248',
  vermillionRGB: '210, 96, 78',
  lineAlpha: 0.13,
  eclipticAlpha: 0.16,
  ringAlpha: 0.07,
  labelColor: 'rgba(224, 184, 101, 0.30)',
}

// Light Mode: Su-Jian Song-Ink (素箋松煙 — Dunhuang / Suzhou star chart on aged Xuan-paper)
const LIGHT_PALETTE: SkyPalette = {
  goldPalette: [[154, 108, 18], [132, 90, 14], [176, 130, 42]],
  pearlPalette: [[84, 78, 70], [82, 96, 114]],
  antares: [168, 56, 44],
  vega: [68, 98, 124],
  lineColor: '138, 98, 18',
  goldHiRGB: '116, 76, 8',
  pearlRGB: '90, 82, 72',
  antaresRGB: '172, 56, 44',
  vegaRGB: '64, 98, 130',
  vermillionRGB: '168, 56, 44',
  lineAlpha: 0.15,
  eclipticAlpha: 0.19,
  ringAlpha: 0.085,
  labelColor: 'rgba(128, 90, 16, 0.36)',
}

const SHAO_YONG_HEXAGRAMS = getShaoYongHexagramCircle()

function getMeteorPalette(tint: MeteorTint, isDark: boolean): { head: string; tail: string } {
  if (isDark) {
    if (tint === 'pearl') return { head: '248, 250, 255', tail: '204, 214, 228' }
    if (tint === 'ember') return { head: '255, 244, 214', tail: '234, 152, 88' }
    return { head: '255, 248, 226', tail: '224, 184, 101' }
  }
  // Su-Jian Song-Ink (Light Mode): antique gold, warm mineral ink-silver, warm bronze-amber (never green)
  if (tint === 'pearl') return { head: '78, 74, 68', tail: '132, 124, 112' }
  if (tint === 'ember') return { head: '148, 72, 28', tail: '188, 120, 48' }
  return { head: '112, 76, 10', tail: '172, 124, 28' }
}

/** Refined Han-dynasty TLV bronze-mirror line-art watermark emblems for the Four Sacred Beasts. */
function drawHanBeastEmblem(
  ctx: CanvasRenderingContext2D,
  id: 'bird' | 'dragon' | 'turtle' | 'tiger',
  x: number,
  y: number,
  scale: number,
  strokeColor: string,
  rotRad: number,
) {
  ctx.save()
  ctx.translate(x, y)
  if (rotRad) ctx.rotate(rotRad)
  ctx.strokeStyle = strokeColor
  ctx.lineWidth = 1.15
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'

  if (id === 'dragon') {
    // Sinuous Han cloud-dragon S-scroll + cloud tail + horn & whisker
    ctx.beginPath()
    ctx.moveTo(-30 * scale, 10 * scale)
    ctx.quadraticCurveTo(-34 * scale, 18 * scale, -24 * scale, 15 * scale)
    ctx.bezierCurveTo(-16 * scale, -18 * scale, 4 * scale, 18 * scale, 18 * scale, -12 * scale)
    ctx.bezierCurveTo(24 * scale, -22 * scale, 32 * scale, -14 * scale, 26 * scale, -6 * scale)
    ctx.stroke()
    ctx.beginPath()
    ctx.moveTo(22 * scale, -15 * scale)
    ctx.lineTo(18 * scale, -24 * scale)
    ctx.moveTo(26 * scale, -11 * scale)
    ctx.lineTo(35 * scale, -14 * scale)
    ctx.stroke()
  } else if (id === 'bird') {
    // Han Vermilion Bird: outstretched wings + phoenix crest + triple plume tail
    ctx.beginPath()
    ctx.moveTo(-34 * scale, -4 * scale)
    ctx.quadraticCurveTo(-16 * scale, -22 * scale, 0, -4 * scale)
    ctx.quadraticCurveTo(16 * scale, -22 * scale, 34 * scale, -4 * scale)
    ctx.moveTo(-24 * scale, 3 * scale)
    ctx.quadraticCurveTo(-10 * scale, -8 * scale, 0, 6 * scale)
    ctx.quadraticCurveTo(10 * scale, -8 * scale, 24 * scale, 3 * scale)
    ctx.moveTo(0, -14 * scale)
    ctx.lineTo(-3 * scale, -20 * scale)
    ctx.moveTo(0, -14 * scale)
    ctx.lineTo(0, 18 * scale)
    ctx.moveTo(0, 10 * scale)
    ctx.quadraticCurveTo(-6 * scale, 16 * scale, -10 * scale, 21 * scale)
    ctx.moveTo(0, 10 * scale)
    ctx.quadraticCurveTo(6 * scale, 16 * scale, 10 * scale, 21 * scale)
    ctx.stroke()
  } else if (id === 'tiger') {
    // Han White Tiger: leaping ridge + curled tail + iconic "王" stripes
    ctx.beginPath()
    ctx.moveTo(-34 * scale, 2 * scale)
    ctx.quadraticCurveTo(-30 * scale, 14 * scale, -22 * scale, 8 * scale)
    ctx.quadraticCurveTo(-10 * scale, -16 * scale, 6 * scale, -6 * scale)
    ctx.quadraticCurveTo(18 * scale, 0, 28 * scale, -12 * scale)
    ctx.moveTo(-8 * scale, -8 * scale)
    ctx.lineTo(-10 * scale, 4 * scale)
    ctx.moveTo(0, -7 * scale)
    ctx.lineTo(-2 * scale, 5 * scale)
    ctx.moveTo(8 * scale, -4 * scale)
    ctx.lineTo(6 * scale, 7 * scale)
    ctx.stroke()
  } else {
    // Han Xuanwu: hexagonal tortoise shell + entwined serpent wave with head
    ctx.beginPath()
    for (let k = 0; k < 6; k++) {
      const a = (k * Math.PI) / 3
      const px = Math.cos(a) * 14 * scale
      const py = Math.sin(a) * 11 * scale
      if (k === 0) ctx.moveTo(px, py)
      else ctx.lineTo(px, py)
    }
    ctx.closePath()
    ctx.stroke()
    ctx.beginPath()
    ctx.moveTo(-28 * scale, 6 * scale)
    ctx.bezierCurveTo(-14 * scale, -22 * scale, 14 * scale, 22 * scale, 26 * scale, -6 * scale)
    ctx.quadraticCurveTo(30 * scale, -12 * scale, 24 * scale, -14 * scale)
    ctx.stroke()
  }
  ctx.restore()
}

function drawOctagon(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  strokeStyle: string,
  lineWidth: number,
) {
  ctx.save()
  ctx.strokeStyle = strokeStyle
  ctx.lineWidth = lineWidth
  ctx.beginPath()
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4 + Math.PI / 8
    const x = cx + Math.cos(a) * radius
    const y = cy + Math.sin(a) * radius
    if (i === 0) ctx.moveTo(x, y)
    else ctx.lineTo(x, y)
  }
  ctx.closePath()
  ctx.stroke()
  ctx.restore()
}

function drawTrigramBars(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  theta: number,
  lines: readonly [0 | 1, 0 | 1, 0 | 1],
  barW: number,
  barGap: number,
  strokeStyle: string,
  lineWidth: number,
) {
  ctx.save()
  ctx.translate(cx + Math.cos(theta) * radius, cy + Math.sin(theta) * radius)
  ctx.rotate(theta + Math.PI / 2)
  ctx.strokeStyle = strokeStyle
  ctx.lineWidth = lineWidth
  ctx.lineCap = 'round'
  for (let row = 0; row < 3; row++) {
    const y = (row - 1) * barGap
    if (lines[row] === 1) {
      ctx.beginPath()
      ctx.moveTo(-barW / 2, y)
      ctx.lineTo(barW / 2, y)
      ctx.stroke()
    } else {
      const gap = barW * 0.16
      ctx.beginPath()
      ctx.moveTo(-barW / 2, y)
      ctx.lineTo(-gap, y)
      ctx.moveTo(gap, y)
      ctx.lineTo(barW / 2, y)
      ctx.stroke()
    }
  }
  ctx.restore()
}

function draw64HexagramRing(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  bandThick: number,
  strokeStyle: string,
) {
  ctx.save()
  ctx.strokeStyle = strokeStyle
  ctx.lineWidth = 0.85
  const barW = Math.max(4.2, ((2 * Math.PI * radius) / 64) * 0.56)
  const stepY = bandThick / 6.5

  for (let i = 0; i < SHAO_YONG_HEXAGRAMS.length; i++) {
    const slot = SHAO_YONG_HEXAGRAMS[i]
    ctx.save()
    ctx.translate(cx + Math.cos(slot.theta) * radius, cy + Math.sin(slot.theta) * radius)
    ctx.rotate(slot.theta + Math.PI / 2)
    for (let row = 0; row < 6; row++) {
      // row=0 is OUTERMOST (上爻 = bit 0); row=5 is INNERMOST (初爻 = bit 5)
      const isYang = ((slot.value >> row) & 1) === 1
      const y = (row - 2.5) * stepY
      if (isYang) {
        ctx.beginPath()
        ctx.moveTo(-barW / 2, y)
        ctx.lineTo(barW / 2, y)
        ctx.stroke()
      } else {
        ctx.beginPath()
        ctx.moveTo(-barW / 2, y)
        ctx.lineTo(-barW * 0.14, y)
        ctx.moveTo(barW * 0.14, y)
        ctx.lineTo(barW / 2, y)
        ctx.stroke()
      }
    }
    ctx.restore()
  }
  ctx.restore()
}

function drawRingGlyphs(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  labels: readonly string[],
  rotRad: number,
  fontSize: number,
  fillStyle: string,
  radialTicks: number,
  tickColor: string,
  dir: 1 | -1,
) {
  const n = labels.length
  ctx.save()
  ctx.font = `400 ${fontSize}px "Noto Serif TC", "Songti TC", serif`
  ctx.fillStyle = fillStyle
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  for (let i = 0; i < n; i++) {
    const theta = dir * (i / n) * Math.PI * 2 - Math.PI / 2 + rotRad
    ctx.save()
    ctx.translate(cx + Math.cos(theta) * radius, cy + Math.sin(theta) * radius)
    ctx.rotate(theta + Math.PI / 2)
    ctx.fillText(labels[i], 0, 0)
    ctx.restore()
    if (radialTicks > 0) {
      const tickTheta = dir * ((i + 0.5) / n) * Math.PI * 2 - Math.PI / 2 + rotRad
      ctx.strokeStyle = tickColor
      ctx.lineWidth = 0.65
      ctx.beginPath()
      ctx.moveTo(cx + Math.cos(tickTheta) * (radius - radialTicks), cy + Math.sin(tickTheta) * (radius - radialTicks))
      ctx.lineTo(cx + Math.cos(tickTheta) * (radius + radialTicks), cy + Math.sin(tickTheta) * (radius + radialTicks))
      ctx.stroke()
    }
  }
  ctx.restore()
}

/**
 * Global Ancient Chinese Astronomy celestial sky canvas.
 *
 * Mounted once in root layout (`fixed inset-0 z-0 pointer-events-none`) so the
 * celestial vault — Polaris, Big Dipper, 23.44° Ecliptic belt, 28-Mansion
 * asterisms, and diverse meteors — flows serenely across every route.
 *
 * During divination waiting (`xuanji:celestialRitual`), Polaris glides seamlessly
 * behind the spinning Taiji core to unfold the complete classical Chinese
 * celestial cosmology: Octagonal Post-Heaven Bagua, 24 Mountains, Shao Yong
 * 64-Hexagram Circle, 28 Lunar Mansions, Ziwei Enclosure, North & South Dippers,
 * Four Symbols + Han bronze-mirror watermarks, Milky Way + Vega/Altair, and
 * Five Classical Planets moving prograde along the Ecliptic.
 */
export default function StarField() {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    let width = 0
    let height = 0
    let dpr = 1
    let isDark = document.documentElement.classList.contains('dark')

    const syncSize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2)
      width = window.innerWidth
      height = window.innerHeight
      canvas.width = Math.floor(width * dpr)
      canvas.height = Math.floor(height * dpr)
      canvas.style.width = `${width}px`
      canvas.style.height = `${height}px`
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }

    syncSize()

    const isMobile = width < 640
    const fieldStars = generateFieldStars(isMobile ? 85 : 155)
    const milkyWayDust = generateMilkyWayDust(isMobile ? 110 : 185)
    const baseSolarLon = getCurrentSolarLongitudeDeg()
    let celestialAngleDeg = baseSolarLon

    // Divination ritual linkage state
    let ritualTarget: CelestialRitualPayload = { active: false }
    let ritualBlend = 0
    let poleX = width * 0.56
    let poleY = height * 0.25
    let driftSpeed = CELESTIAL_DRIFT_DEG_PER_SEC
    let smoothedCoreR = 46
    let smoothedSlotR = 190

    const meteors: MeteorSpec[] = []
    const pendingTimers = new Set<ReturnType<typeof setTimeout>>()
    const interactionTimestamps: number[] = []
    const ACTIVITY_WINDOW_MS = 10_000
    const MAX_CONCURRENT_METEORS = 5
    let lastInteractionSpawnAt = 0
    let interactionCountSinceSpawn = 0
    let nextMeteorAt = performance.now() + 2600 + Math.random() * 3200

    const pruneActivity = (now: number): number => {
      while (interactionTimestamps.length > 0 && now - interactionTimestamps[0] > ACTIVITY_WINDOW_MS) {
        interactionTimestamps.shift()
      }
      return interactionTimestamps.length
    }

    const drawStar = (
      x: number,
      y: number,
      r: number,
      rgb: readonly [number, number, number],
      alpha: number,
      crossGlint: boolean,
    ) => {
      if (r > 1.35) {
        const g = ctx.createRadialGradient(x, y, 0, x, y, r * 3.6)
        g.addColorStop(0, `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${alpha * 0.40})`)
        g.addColorStop(1, `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, 0)`)
        ctx.fillStyle = g
        ctx.beginPath()
        ctx.arc(x, y, r * 3.6, 0, Math.PI * 2)
        ctx.fill()
      }

      if (crossGlint && alpha > 0.42) {
        const len = r * 4.2
        ctx.save()
        ctx.strokeStyle = `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${alpha * 0.34})`
        ctx.lineWidth = 0.7
        ctx.beginPath()
        ctx.moveTo(x - len, y)
        ctx.lineTo(x + len, y)
        ctx.moveTo(x, y - len)
        ctx.lineTo(x, y + len)
        ctx.stroke()
        ctx.restore()
      }

      ctx.beginPath()
      ctx.arc(x, y, r, 0, Math.PI * 2)
      ctx.fillStyle = `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${alpha})`
      ctx.fill()
    }

    const drawStarRGB = (x: number, y: number, r: number, rgbStr: string, alpha: number, crossGlint: boolean) => {
      if (r > 1.45) {
        const g = ctx.createRadialGradient(x, y, 0, x, y, r * 3.8)
        g.addColorStop(0, `rgba(${rgbStr}, ${alpha * 0.42})`)
        g.addColorStop(1, `rgba(${rgbStr}, 0)`)
        ctx.fillStyle = g
        ctx.beginPath()
        ctx.arc(x, y, r * 3.8, 0, Math.PI * 2)
        ctx.fill()
      }
      if (crossGlint && alpha > 0.45) {
        const len = r * 4.2
        ctx.save()
        ctx.strokeStyle = `rgba(${rgbStr}, ${alpha * 0.32})`
        ctx.lineWidth = 0.7
        ctx.beginPath()
        ctx.moveTo(x - len, y)
        ctx.lineTo(x + len, y)
        ctx.moveTo(x, y - len)
        ctx.lineTo(x, y + len)
        ctx.stroke()
        ctx.restore()
      }
      ctx.beginPath()
      ctx.arc(x, y, r, 0, Math.PI * 2)
      ctx.fillStyle = `rgba(${rgbStr}, ${alpha})`
      ctx.fill()
    }

    const spawnNaturalMeteor = (hintX?: number) => {
      if (meteors.length >= MAX_CONCURRENT_METEORS) return
      const r = Math.random()
      const xOverride =
        typeof hintX === 'number' && Number.isFinite(hintX)
          ? Math.max(width * 0.06, Math.min(width * 0.92, hintX + (Math.random() - 0.5) * width * 0.28))
          : undefined
      if (r < 0.38) {
        meteors.push(createMeteorSpec('micro', width, height, Math.random, xOverride !== undefined ? { x: xOverride } : {}))
      } else if (r < 0.76) {
        meteors.push(createMeteorSpec('classic', width, height, Math.random, xOverride !== undefined ? { x: xOverride } : {}))
      } else if (r < 0.90) {
        // Paired twin meteor gliding along parallel radiant trajectory
        const lead = createMeteorSpec('classic', width, height, Math.random, xOverride !== undefined ? { x: xOverride } : {})
        meteors.push(lead)
        const delay = 150 + Math.random() * 240
        const perp = lead.angle + Math.PI / 2
        const offset = (Math.random() < 0.5 ? 1 : -1) * (34 + Math.random() * 68)
        const timer = setTimeout(() => {
          pendingTimers.delete(timer)
          if (meteors.length >= MAX_CONCURRENT_METEORS) return
          meteors.push(
            createMeteorSpec('micro', width, height, Math.random, {
              x: lead.x + Math.cos(perp) * offset,
              y: lead.y + Math.sin(perp) * offset,
              angle: lead.angle + (Math.random() - 0.5) * 0.03,
              peakAlpha: 0.46 + Math.random() * 0.22,
            }),
          )
        }, delay)
        pendingTimers.add(timer)
      } else {
        meteors.push(createMeteorSpec('bolide', width, height, Math.random, xOverride !== undefined ? { x: xOverride } : {}))
      }
    }

    // User interaction resonance: frequent clicks / taps gently awaken more meteors
    const recordUserActivity = (clientX?: number) => {
      if (prefersReduced || document.hidden) return
      const now = performance.now()
      interactionTimestamps.push(now)
      const recentCount = pruneActivity(now)
      interactionCountSinceSpawn++

      const targetNext = now + computeMeteorCooldownMs(recentCount)
      if (targetNext < nextMeteorAt) {
        nextMeteorAt = targetNext
      }

      const minGap = recentCount >= 6 ? 750 : 1250
      if (
        recentCount >= 2 &&
        interactionCountSinceSpawn >= 2 &&
        now - lastInteractionSpawnAt >= minGap &&
        meteors.length < MAX_CONCURRENT_METEORS
      ) {
        lastInteractionSpawnAt = now
        interactionCountSinceSpawn = 0
        spawnNaturalMeteor(clientX)
      }
    }

    const onPointerDown = (e: PointerEvent) => recordUserActivity(e.clientX)
    const onKeyDown = () => recordUserActivity()
    window.addEventListener('pointerdown', onPointerDown, { passive: true })
    window.addEventListener('keydown', onKeyDown, { passive: true })

    const drawRitualCosmology = (ts: number, pal: SkyPalette, domeAngleRad: number, staticMode: boolean) => {
      const b = ritualBlend
      if (b <= 0.01) return

      const maxDim = Math.max(width, height)
      const minDim = Math.min(width, height)
      const goldRGB = pal.lineColor
      const dipHandleAngle = RITUAL_NORTH_DIPPER.stars[6].a + domeAngleRad

      const safeTopY = ritualTarget.safeTopY ?? 72
      const safeBottomY = ritualTarget.safeBottomY ?? height - 72
      const safeLeftX = ritualTarget.safeLeftX ?? 16
      const safeRightX = ritualTarget.safeRightX ?? width - 16

      // Clip cleanly to the active workspace horizontal band when desktop Master Drawer is open
      ctx.save()
      if (safeRightX < width - 24 || safeLeftX > 24) {
        ctx.beginPath()
        ctx.rect(Math.max(0, safeLeftX - 16), 0, Math.min(width, safeRightX - safeLeftX + 32), height)
        ctx.clip()
      }

      // 1. Milky Way Band (天河銀漢) + 織女 & 河鼓(牛郎) — rigidly locked to celestial skyRad
      const riverAngle = -Math.PI / 4 + domeAngleRad
      const cosR = Math.cos(riverAngle)
      const sinR = Math.sin(riverAngle)
      const spanR = maxDim * 0.72

      ctx.save()
      ctx.translate(poleX, poleY)
      ctx.rotate(riverAngle)
      const rGrad = ctx.createLinearGradient(0, -minDim * 0.16, 0, minDim * 0.16)
      rGrad.addColorStop(0, `rgba(${pal.pearlRGB}, 0)`)
      rGrad.addColorStop(0.5, `rgba(${pal.pearlRGB}, ${(isDark ? 0.032 : 0.035) * b})`)
      rGrad.addColorStop(1, `rgba(${pal.pearlRGB}, 0)`)
      ctx.fillStyle = rGrad
      ctx.fillRect(-spanR, -minDim * 0.16, spanR * 2, minDim * 0.32)
      ctx.restore()

      for (let i = 0; i < milkyWayDust.length; i++) {
        const d = milkyWayDust[i]
        const lx = d.t * spanR
        const ly = d.w * minDim
        const x = poleX + lx * cosR - ly * sinR
        const y = poleY + lx * sinR + ly * cosR
        if (x < safeLeftX - 8 || x > safeRightX + 8 || y < -8 || y > height + 8) continue
        const tw = d.a * (staticMode ? 0.85 : 0.7 + 0.3 * Math.sin(ts * 0.001 + d.p)) * b
        ctx.fillStyle = `rgba(${pal.pearlRGB}, ${tw})`
        ctx.beginPath()
        ctx.arc(x, y, d.r, 0, Math.PI * 2)
        ctx.fill()
      }

      // 織女 (Vega) & 河鼓二 (Altair) flanking opposite banks of 天河 near 牛女宿
      const bankSpan = Math.min(smoothedSlotR * 1.42, minDim * 0.41)
      const bankOff = minDim * 0.085
      const vx = poleX + (-bankSpan * 0.92) * cosR - (-bankOff) * sinR
      const vy = poleY + (-bankSpan * 0.92) * sinR + (-bankOff) * cosR
      const ax = poleX + (-bankSpan * 0.84) * cosR - (bankOff * 1.1) * sinR
      const ay = poleY + (-bankSpan * 0.84) * sinR + (bankOff * 1.1) * cosR

      if (vx > safeLeftX + 12 && vx < safeRightX - 28 && vy > safeTopY && vy < safeBottomY) {
        drawStarRGB(vx, vy, 2.3, pal.vegaRGB, 0.82 * b, true)
        ctx.font = '10.5px "Noto Serif TC", "Songti TC", serif'
        ctx.textAlign = 'left'
        ctx.fillStyle = `rgba(${pal.vegaRGB}, ${(isDark ? 0.50 : 0.58) * b})`
        ctx.fillText('織女', vx + 8, vy - 5)
      }
      if (ax > safeLeftX + 12 && ax < safeRightX - 28 && ay > safeTopY && ay < safeBottomY) {
        drawStarRGB(ax, ay, 2.0, pal.goldHiRGB, 0.78 * b, true)
        ctx.font = '10.5px "Noto Serif TC", "Songti TC", serif'
        ctx.textAlign = 'left'
        ctx.fillStyle = `rgba(${goldRGB}, ${(isDark ? 0.46 : 0.54) * b})`
        ctx.fillText('河鼓', ax + 8, ay + 12)
      }

      // 2. Eight Bagua Celestial Meridians + Big Dipper Handle Sector Wash
      ctx.save()
      for (let i = 0; i < 8; i++) {
        const boundaryAng = (i * Math.PI) / 4 - Math.PI / 2 + Math.PI / 8
        ctx.strokeStyle = `rgba(${goldRGB}, ${(isDark ? 0.05 : 0.07) * b})`
        ctx.lineWidth = 0.75
        ctx.beginPath()
        ctx.moveTo(poleX + Math.cos(boundaryAng) * (smoothedSlotR * 0.96), poleY + Math.sin(boundaryAng) * (smoothedSlotR * 0.96))
        ctx.lineTo(poleX + Math.cos(boundaryAng) * maxDim, poleY + Math.sin(boundaryAng) * maxDim)
        ctx.stroke()
      }

      const coneSpan = Math.PI / 8
      const sectorGrad = ctx.createRadialGradient(poleX, poleY, smoothedCoreR * 1.4, poleX, poleY, maxDim * 0.56)
      sectorGrad.addColorStop(0, `rgba(${goldRGB}, ${(isDark ? 0.08 : 0.065) * b})`)
      sectorGrad.addColorStop(0.55, `rgba(${goldRGB}, ${(isDark ? 0.03 : 0.024) * b})`)
      sectorGrad.addColorStop(1, `rgba(${goldRGB}, 0)`)
      ctx.fillStyle = sectorGrad
      ctx.beginPath()
      ctx.moveTo(poleX, poleY)
      ctx.arc(poleX, poleY, maxDim * 0.56, dipHandleAngle - coneSpan, dipHandleAngle + coneSpan)
      ctx.closePath()
      ctx.fill()
      ctx.restore()

      // 3. Ziwei Enclosure (紫微左垣八星 & 紫微右垣七星 — co-rotates rigidly with celestial sphere)
      const drawZiweiWall = (wall: typeof ZIWEI_LEFT_WALL, label: string) => {
        const pts = wall.map(st => ({
          x: poleX + Math.cos(st.a + domeAngleRad) * (smoothedSlotR * st.r),
          y: poleY + Math.sin(st.a + domeAngleRad) * (smoothedSlotR * st.r),
          m: st.m,
        }))
        ctx.save()
        ctx.strokeStyle = `rgba(${goldRGB}, ${(isDark ? 0.16 : 0.20) * b})`
        ctx.lineWidth = 0.8
        ctx.beginPath()
        pts.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)))
        ctx.stroke()
        ctx.restore()

        pts.forEach(p => drawStarRGB(p.x, p.y, p.m, goldRGB, 0.58 * b, false))
        const mid = pts[Math.floor(pts.length / 2)]
        if (mid.x > safeLeftX + 24 && mid.x < safeRightX - 24 && mid.y > safeTopY && mid.y < safeBottomY) {
          ctx.font = '10px "Noto Serif TC", "Songti TC", serif'
          ctx.textAlign = 'center'
          ctx.fillStyle = `rgba(${goldRGB}, ${(isDark ? 0.28 : 0.36) * b})`
          ctx.fillText(label, mid.x, mid.y - 10)
        }
      }
      drawZiweiWall(ZIWEI_LEFT_WALL, '紫微左垣')
      drawZiweiWall(ZIWEI_RIGHT_WALL, '紫微右垣')

      // 4. Five Classical Planets (五緯：金木水火土) Prograde (自西向東 / CCW) along 23.44° Ecliptic
      const eclRx = smoothedSlotR * 1.46
      const eclRy = smoothedSlotR * 1.18
      const eclTilt = -0.36
      ctx.save()
      ctx.translate(poleX, poleY)
      ctx.rotate(eclTilt)
      ctx.setLineDash([4, 7])
      ctx.strokeStyle = `rgba(${goldRGB}, ${(isDark ? 0.11 : 0.14) * b})`
      ctx.lineWidth = 0.85
      ctx.beginPath()
      ctx.ellipse(0, 0, eclRx, eclRy, 0, 0, Math.PI * 2)
      ctx.stroke()
      ctx.restore()

      const cosT = Math.cos(eclTilt)
      const sinT = Math.sin(eclTilt)
      const planetSec = staticMode ? 0 : ts * 0.001
      FIVE_CLASSICAL_PLANETS.forEach(pl => {
        const ang = pl.angle - planetSec * pl.speed
        const ex = Math.cos(ang) * eclRx
        const ey = Math.sin(ang) * eclRy
        const x = poleX + ex * cosT - ey * sinT
        const y = poleY + ex * sinT + ey * cosT
        if (x < safeLeftX || x > safeRightX - 24 || y < safeTopY - 8 || y > safeBottomY + 8) return
        const rgb = isDark ? pl.darkRGB : pl.lightRGB

        ctx.save()
        ctx.strokeStyle = `rgba(${rgb}, ${0.32 * b})`
        ctx.lineWidth = 0.8
        ctx.beginPath()
        ctx.arc(x, y, pl.r + 3.2, 0, Math.PI * 2)
        ctx.stroke()
        ctx.restore()

        drawStarRGB(x, y, pl.r, rgb, 0.88 * b, false)
        ctx.font = '10px "Noto Serif TC", "Songti TC", serif'
        ctx.textAlign = 'left'
        ctx.fillStyle = `rgba(${rgb}, ${(isDark ? 0.56 : 0.66) * b})`
        ctx.fillText(pl.name, x + 8, y + 3)
      })

      // 5. Four-Symbol Star Chains + Han Bronze-Mirror Watermarks (locked rigidly to skyRad)
      const availVertR = Math.max(135, Math.min(poleY - safeTopY, safeBottomY - poleY))
      const availHorizR = Math.max(135, Math.min(poleX - safeLeftX - 20, safeRightX - poleX - 20))
      const fourScale = Math.min(smoothedSlotR * 1.06, Math.min(availVertR, availHorizR) / 1.62)

      FOUR_SYMBOL_CONSTELLATIONS.forEach(fs => {
        const curAngle = fs.baseAngle + domeAngleRad
        // Culmination resonance across True South (-π/2, 《尚書·堯典》四仲中星見於南)
        const culmination = Math.max(0, 1 - angularDist(curAngle, -Math.PI / 2) / (Math.PI / 2.2))

        const pts = fs.stars.map(st => ({
          x: poleX + Math.cos(curAngle + st.da) * (fourScale * st.r),
          y: poleY + Math.sin(curAngle + st.da) * (fourScale * st.r),
          m: st.m,
          tint: st.tint,
        }))

        const ex = poleX + Math.cos(curAngle) * (fourScale * 1.46)
        const ey = poleY + Math.sin(curAngle) * (fourScale * 1.46)
        if (ex > safeLeftX + 12 && ex < safeRightX - 12 && ey > safeTopY && ey < safeBottomY) {
          const emblemAlpha = ((isDark ? 0.08 : 0.10) + culmination * (isDark ? 0.16 : 0.18)) * b
          drawHanBeastEmblem(
            ctx,
            fs.id,
            ex,
            ey,
            Math.min(1.15, minDim / 780),
            `rgba(${goldRGB}, ${emblemAlpha})`,
            curAngle + Math.PI / 2,
          )
        }

        ctx.save()
        ctx.strokeStyle = `rgba(${goldRGB}, ${(0.15 + culmination * 0.25) * b})`
        ctx.lineWidth = 0.8 + culmination * 0.35
        fs.edges.forEach(([u, v]) => {
          ctx.beginPath()
          ctx.moveTo(pts[u].x, pts[u].y)
          ctx.lineTo(pts[v].x, pts[v].y)
          ctx.stroke()
        })
        ctx.restore()

        pts.forEach(p => {
          const rgb =
            p.tint === 'antares'
              ? pal.antaresRGB
              : p.tint === 'vega'
                ? pal.vegaRGB
                : culmination > 0.4
                  ? pal.goldHiRGB
                  : goldRGB
          drawStarRGB(p.x, p.y, p.m + culmination * 0.35, rgb, (0.52 + culmination * 0.42) * b, p.m >= 2.3)
        })

        const lx = poleX + Math.cos(curAngle) * (fourScale * 1.62)
        const ly = poleY + Math.sin(curAngle) * (fourScale * 1.62)
        if (lx > safeLeftX + 38 && lx < safeRightX - 38 && ly > safeTopY && ly < safeBottomY) {
          ctx.font = '11px "Noto Serif TC", "Songti TC", serif'
          ctx.textAlign = 'center'
          ctx.fillStyle = `rgba(${culmination > 0.35 ? pal.goldHiRGB : goldRGB}, ${(0.30 + culmination * 0.44) * b})`
          ctx.fillText(fs.label, lx, ly)
        }
      })

      // 6. North Dipper (北斗七星, 斗柄指角) & South Dipper (南斗六星, 斗宿天河畔)
      const drawRitualDipper = (
        starsList: typeof RITUAL_NORTH_DIPPER.stars,
        edges: readonly [number, number][],
        label: string,
        highlightTip: boolean,
      ) => {
        const pts = starsList.map(st => ({
          x: poleX + Math.cos(st.a + domeAngleRad) * (st.r * smoothedSlotR),
          y: poleY + Math.sin(st.a + domeAngleRad) * (st.r * smoothedSlotR),
          m: st.m,
        }))
        ctx.save()
        ctx.strokeStyle = `rgba(${goldRGB}, ${0.30 * b})`
        ctx.lineWidth = 0.95
        edges.forEach(([u, v]) => {
          ctx.beginPath()
          ctx.moveTo(pts[u].x, pts[u].y)
          ctx.lineTo(pts[v].x, pts[v].y)
          ctx.stroke()
        })
        ctx.restore()

        pts.forEach((p, idx) => {
          const isTip = highlightTip && idx === pts.length - 1
          const tw = staticMode ? 0.85 : 0.72 + 0.24 * Math.sin(ts * 0.002 + idx)
          drawStarRGB(p.x, p.y, p.m, isTip ? pal.goldHiRGB : goldRGB, tw * b, isTip)
        })

        if (pts[3].x > safeLeftX + 12 && pts[3].x < safeRightX - 28 && pts[3].y > safeTopY && pts[3].y < safeBottomY) {
          ctx.font = '11px "Noto Serif TC", "Songti TC", serif'
          ctx.textAlign = 'left'
          ctx.fillStyle = `rgba(${goldRGB}, ${0.52 * b})`
          ctx.fillText(label, pts[3].x + 10, pts[3].y - 8)
        }
      }
      drawRitualDipper(RITUAL_NORTH_DIPPER.stars, RITUAL_NORTH_DIPPER.edges, '北斗', true)
      drawRitualDipper(RITUAL_SOUTH_DIPPER.stars, RITUAL_SOUTH_DIPPER.edges, '南斗', false)

      // 7. Central Octagonal Bagua + Multi-Ring Luopan (strictly inside slotRadius * 0.96)
      const r0 = smoothedCoreR * 1.18
      const rMax = smoothedSlotR * 0.96
      const span = Math.max(70, rMax - r0)
      const showHex64 = span >= 78

      const rBaguaMid = r0 + span * 0.21
      const rBaguaOut = r0 + span * 0.40
      const rMtnMid = r0 + span * 0.56
      const rMtnOut = r0 + span * 0.69
      const rHexMid = r0 + span * 0.785
      const rHexOut = r0 + span * 0.87
      const rMansionMid = r0 + span * 0.935
      const rMansionOut = r0 + span * 1.00

      // Vermillion Tianxin Crosshair (朱砂天心十道)
      ctx.save()
      ctx.strokeStyle = `rgba(${pal.vermillionRGB}, ${(isDark ? 0.16 : 0.18) * b})`
      ctx.lineWidth = 0.85
      ;[0, Math.PI / 2, Math.PI, Math.PI * 1.5].forEach(ang => {
        ctx.beginPath()
        ctx.moveTo(poleX + Math.cos(ang) * (r0 + 2), poleY + Math.sin(ang) * (r0 + 2))
        ctx.lineTo(poleX + Math.cos(ang) * (rMansionOut + 8), poleY + Math.sin(ang) * (rMansionOut + 8))
        ctx.stroke()
      })
      ctx.restore()

      // Inner circle + Double-hairline Post-Heaven Bagua Octagon
      ctx.save()
      ctx.strokeStyle = `rgba(${goldRGB}, ${0.26 * b})`
      ctx.lineWidth = 0.9
      ctx.beginPath()
      ctx.arc(poleX, poleY, r0, 0, Math.PI * 2)
      ctx.stroke()
      ctx.restore()

      drawOctagon(ctx, poleX, poleY, rBaguaOut, `rgba(${goldRGB}, ${(isDark ? 0.36 : 0.42) * b})`, 1.15)
      drawOctagon(ctx, poleX, poleY, rBaguaOut - 4, `rgba(${goldRGB}, ${(isDark ? 0.14 : 0.18) * b})`, 0.75)

      ctx.save()
      ctx.strokeStyle = `rgba(${goldRGB}, ${0.15 * b})`
      ctx.lineWidth = 0.7
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4 - Math.PI / 2 + Math.PI / 8
        ctx.beginPath()
        ctx.moveTo(poleX + Math.cos(a) * r0, poleY + Math.sin(a) * r0)
        ctx.lineTo(poleX + Math.cos(a) * rBaguaOut, poleY + Math.sin(a) * rBaguaOut)
        ctx.stroke()
      }
      ctx.restore()

      const barW = Math.max(13, span * 0.125)
      const barGap = Math.max(3.8, span * 0.032)
      const nameFont = Math.max(10, Math.min(13.5, span * 0.068))

      POST_HEAVEN_BAGUA.forEach((p, idx) => {
        const theta = (idx * Math.PI) / 4 - Math.PI / 2
        const res = Math.max(0, 1 - angularDist(theta, dipHandleAngle) / (Math.PI / 4))
        const color =
          res > 0.3
            ? `rgba(${pal.goldHiRGB}, ${(0.74 + res * 0.26) * b})`
            : `rgba(${goldRGB}, ${(isDark ? 0.62 : 0.72) * b})`

        drawTrigramBars(ctx, poleX, poleY, rBaguaMid + span * 0.025, theta, p.lines, barW, barGap, color, 1.85 + res * 0.55)

        const nx = poleX + Math.cos(theta) * (r0 + span * 0.09)
        const ny = poleY + Math.sin(theta) * (r0 + span * 0.09)
        ctx.save()
        ctx.translate(nx, ny)
        ctx.rotate(theta + Math.PI / 2)
        ctx.font = `500 ${nameFont}px "Noto Serif TC", "Songti TC", serif`
        ctx.fillStyle = color
        ctx.textAlign = 'center'
        ctx.textBaseline = 'middle'
        ctx.fillText(p.name, 0, 0)
        ctx.restore()
      })

      // Ring 2: Earth Plate 24 Mountains (地盤正針二十四山 — FIXED & LOCKED to Bagua "一卦管三山")
      ctx.save()
      ctx.strokeStyle = `rgba(${goldRGB}, ${0.22 * b})`
      ctx.lineWidth = 0.9
      ctx.beginPath()
      ctx.arc(poleX, poleY, rMtnOut, 0, Math.PI * 2)
      ctx.stroke()
      ctx.restore()

      drawRingGlyphs(
        ctx,
        poleX,
        poleY,
        rMtnMid,
        TWENTY_FOUR_MOUNTAINS,
        0,
        Math.max(8.5, Math.min(12, span * 0.058)),
        `rgba(${goldRGB}, ${(isDark ? 0.48 : 0.58) * b})`,
        span * 0.095,
        `rgba(${goldRGB}, ${0.12 * b})`,
        1,
      )

      // Ring 3: Authentic Shao Yong Fu-Xi 64-Hexagram Circle (先天六十四卦圓圖 — 乾南坤北, FIXED)
      if (showHex64) {
        ctx.save()
        ctx.strokeStyle = `rgba(${goldRGB}, ${0.15 * b})`
        ctx.lineWidth = 0.7
        ctx.beginPath()
        ctx.arc(poleX, poleY, rHexOut, 0, Math.PI * 2)
        ctx.stroke()
        ctx.restore()

        draw64HexagramRing(ctx, poleX, poleY, rHexMid, span * 0.12, `rgba(${goldRGB}, ${(isDark ? 0.36 : 0.44) * b})`)
      }

      // Ring 4: Sky Plate 28 Lunar Mansions (天盤二十八宿 — CCW true RA order, locked rigidly to skyRad)
      ctx.save()
      ctx.setLineDash([3, 5])
      ctx.strokeStyle = `rgba(${goldRGB}, ${0.20 * b})`
      ctx.lineWidth = 0.85
      ctx.beginPath()
      ctx.arc(poleX, poleY, rMansionOut, 0, Math.PI * 2)
      ctx.stroke()
      ctx.restore()

      drawRingGlyphs(
        ctx,
        poleX,
        poleY,
        showHex64 ? rMansionMid : (rMtnOut + rMansionOut) / 2,
        TWENTY_EIGHT_MANSIONS_CCW,
        domeAngleRad,
        Math.max(8, Math.min(10.5, span * 0.052)),
        `rgba(${goldRGB}, ${(isDark ? 0.38 : 0.48) * b})`,
        span * 0.045,
        `rgba(${goldRGB}, ${0.09 * b})`,
        -1,
      )

      ctx.restore()
    }

    const drawCelestialVault = (ts: number, staticMode: boolean) => {
      const pal = isDark ? DARK_PALETTE : LIGHT_PALETTE
      ctx.clearRect(0, 0, width, height)

      const maxDim = Math.max(width, height)
      const minDim = Math.min(width, height)
      const domeAngleRad = -(celestialAngleDeg * Math.PI) / 180
      const idleFade = Math.max(0, 1 - ritualBlend * 1.45)

      // Idle-mode Suzhou Astronomical Chart Rings & Tilted Ecliptic (fade smoothly out as ritual unfolds)
      if (idleFade > 0.01) {
        // 1. Subtle Suzhou Astronomical Chart Rings (紫微垣外規 & 天赤道規)
        ctx.save()
        ctx.strokeStyle = `rgba(${pal.lineColor}, ${pal.ringAlpha * idleFade})`
        ctx.lineWidth = 0.8
        const rings = [0.14, 0.34, 0.62]
        rings.forEach((f, idx) => {
          ctx.beginPath()
          ctx.setLineDash(idx === 1 ? [2, 6] : [])
          ctx.arc(poleX, poleY, minDim * f, 0, Math.PI * 2)
          ctx.stroke()
        })
        ctx.setLineDash([])
        ctx.restore()

        // 2. Sweeping 23.44° Tilted Ecliptic Belt (黃道大圓 + 二十四節氣刻度 + 真太陽黃經)
        ctx.save()
        ctx.beginPath()
        for (let d = 0; d <= 360; d += 4) {
          const pt = projectEclipticPoint(d, 0, celestialAngleDeg, poleX, poleY, maxDim, width, height)
          if (d === 0) ctx.moveTo(pt.x, pt.y)
          else ctx.lineTo(pt.x, pt.y)
        }
        ctx.strokeStyle = `rgba(${pal.lineColor}, ${pal.eclipticAlpha * idleFade})`
        ctx.lineWidth = 1
        ctx.setLineDash([4, 6])
        ctx.stroke()
        ctx.setLineDash([])

        // 24 Solar-Term hairline ticks along the Ecliptic
        ctx.strokeStyle = `rgba(${pal.lineColor}, ${pal.eclipticAlpha * 1.1 * idleFade})`
        ctx.lineWidth = 0.8
        for (let k = 0; k < 24; k++) {
          const lon = k * 15
          const pIn = projectEclipticPoint(lon, -1.6, celestialAngleDeg, poleX, poleY, maxDim, width, height)
          const pOut = projectEclipticPoint(lon, 1.6, celestialAngleDeg, poleX, poleY, maxDim, width, height)
          if (!pIn.visible) continue
          ctx.beginPath()
          ctx.moveTo(pIn.x, pIn.y)
          ctx.lineTo(pOut.x, pOut.y)
          ctx.stroke()
        }

        // Real current Solar Longitude subtle golden seal
        const sunPt = projectEclipticPoint(baseSolarLon, 0, celestialAngleDeg, poleX, poleY, maxDim, width, height)
        if (sunPt.visible) {
          ctx.beginPath()
          ctx.arc(sunPt.x, sunPt.y, 4.5, 0, Math.PI * 2)
          ctx.strokeStyle = `rgba(${pal.lineColor}, ${0.42 * idleFade})`
          ctx.lineWidth = 1
          ctx.stroke()
          drawStar(sunPt.x, sunPt.y, 2.1, pal.goldPalette[0], 0.82 * idleFade, true)
        }
        ctx.restore()
      }

      // 3. Co-Rotating Background Field Stars (always active across idle & ritual)
      for (let i = 0; i < fieldStars.length; i++) {
        const s = fieldStars[i]
        const a = s.angle + domeAngleRad
        const r = s.radiusFrac * maxDim * 0.72
        const x = poleX + Math.cos(a) * r
        const y = poleY + Math.sin(a) * r
        if (x < -12 || x > width + 12 || y < -12 || y > height + 12) continue

        const alpha = staticMode
          ? s.baseAlpha * (isDark ? 0.95 : 0.82)
          : Math.max(
              isDark ? 0.08 : 0.16,
              Math.min(
                isDark ? 0.90 : 0.72,
                s.baseAlpha + s.alphaAmp * Math.sin(ts * s.twinkleSpeed + s.phase),
              ),
            )
        const palette = s.isPearl ? pal.pearlPalette : pal.goldPalette
        const rgb = palette[s.paletteIdx % palette.length]
        drawStar(x, y, s.mag, rgb, alpha, s.crossGlint)
      }

      // 4 & 5. Idle Polaris, Big Dipper, and Ecliptic Mansions (smoothly hand off to Ritual Cosmology)
      if (idleFade > 0.01) {
        drawStar(poleX, poleY, 2.4, pal.goldPalette[0], (isDark ? 0.90 : 0.80) * idleFade, true)

        const dipPts = BIG_DIPPER.stars.map(st => ({
          x: poleX + Math.cos(st.a + domeAngleRad) * (st.r * minDim),
          y: poleY + Math.sin(st.a + domeAngleRad) * (st.r * minDim),
          mag: st.mag,
        }))
        ctx.save()
        ctx.strokeStyle = `rgba(${pal.lineColor}, ${pal.lineAlpha * 1.15 * idleFade})`
        ctx.lineWidth = 0.85
        BIG_DIPPER.edges.forEach(([u, v]) => {
          ctx.beginPath()
          ctx.moveTo(dipPts[u].x, dipPts[u].y)
          ctx.lineTo(dipPts[v].x, dipPts[v].y)
          ctx.stroke()
        })
        ctx.restore()

        dipPts.forEach((p, idx) => {
          const tw = (staticMode ? 0.78 : 0.72 + 0.2 * Math.sin(ts * 0.0016 + idx)) * idleFade
          drawStar(p.x, p.y, p.mag, pal.goldPalette[idx % pal.goldPalette.length], tw, p.mag >= 1.9)
        })

        ctx.font = '11px "Noto Serif TC", "Songti TC", serif'
        ctx.textAlign = 'left'
        ctx.fillStyle = `rgba(${pal.lineColor}, ${(isDark ? 0.30 : 0.36) * idleFade})`
        ctx.fillText('北極', poleX + 8, poleY + 4)
        ctx.fillText(BIG_DIPPER.name, dipPts[3].x + 10, dipPts[3].y - 8)

        ECLIPTIC_MANSIONS.forEach((m, mIdx) => {
          const pts = m.stars.map(st => ({
            ...projectEclipticPoint(m.lon + st.dl, st.db, celestialAngleDeg, poleX, poleY, maxDim, width, height),
            mag: st.mag,
            tint: st.tint,
          }))
          if (!pts.some(p => p.visible)) return

          ctx.save()
          ctx.strokeStyle = `rgba(${pal.lineColor}, ${pal.lineAlpha * idleFade})`
          ctx.lineWidth = 0.8
          m.edges.forEach(([u, v]) => {
            ctx.beginPath()
            ctx.moveTo(pts[u].x, pts[u].y)
            ctx.lineTo(pts[v].x, pts[v].y)
            ctx.stroke()
          })
          ctx.restore()

          pts.forEach((p, idx) => {
            const rgb =
              p.tint === 'antares'
                ? pal.antares
                : p.tint === 'vega'
                  ? pal.vega
                  : pal.goldPalette[(mIdx + idx) % pal.goldPalette.length]
            const tw =
              (staticMode
                ? 0.74
                : (isDark ? 0.72 : 0.66) + 0.22 * Math.sin(ts * 0.0014 + mIdx * 1.9 + idx)) * idleFade
            drawStar(p.x, p.y, p.mag, rgb, tw, p.mag >= 2.2)
          })

          if (pts[0].visible) {
            ctx.font = '11px "Noto Serif TC", "Songti TC", serif'
            ctx.textAlign = 'left'
            ctx.fillStyle = `rgba(${pal.lineColor}, ${(isDark ? 0.30 : 0.36) * idleFade})`
            ctx.fillText(m.name, pts[0].x + 9, pts[0].y - 8)
          }
        })
      }

      // 6. Full Classical Chinese Cosmology & Octagonal Bagua Luopan during Divination Ritual
      drawRitualCosmology(ts, pal, domeAngleRad, staticMode)
    }

    const syncStaticSnapshot = () => {
      if (ritualTarget.active && ritualTarget.centerX !== undefined && ritualTarget.centerY !== undefined) {
        ritualBlend = 1
        poleX = ritualTarget.centerX
        poleY = ritualTarget.centerY
        smoothedCoreR = ritualTarget.coreRadius ?? 46
        smoothedSlotR = ritualTarget.slotRadius ?? 190
      } else {
        ritualBlend = 0
        poleX = width * 0.56
        poleY = height * 0.25
      }
      drawCelestialVault(performance.now(), true)
    }

    const unsubscribeRitual = subscribe('xuanji:celestialRitual', payload => {
      ritualTarget = payload
      if (prefersReduced) {
        syncStaticSnapshot()
      }
    })

    const themeObserver = new MutationObserver(() => {
      isDark = document.documentElement.classList.contains('dark')
      if (prefersReduced) syncStaticSnapshot()
    })
    themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] })

    const handleResize = () => {
      syncSize()
      if (prefersReduced) syncStaticSnapshot()
    }
    window.addEventListener('resize', handleResize)

    // Quiet static celestial chart when reduced motion is preferred
    if (prefersReduced) {
      syncStaticSnapshot()
      return () => {
        unsubscribeRitual()
        themeObserver.disconnect()
        window.removeEventListener('resize', handleResize)
        window.removeEventListener('pointerdown', onPointerDown)
        window.removeEventListener('keydown', onKeyDown)
      }
    }

    let animId = 0
    let paused = document.hidden
    let lastTs = performance.now()

    const render = (ts: number) => {
      if (paused) {
        lastTs = ts
        animId = requestAnimationFrame(render)
        return
      }

      const dtSec = Math.min(0.05, (ts - lastTs) / 1000)
      lastTs = ts

      // Smooth interpolation between serene idle sky and centered divination ritual cosmology
      const targetBlend = ritualTarget.active ? 1 : 0
      ritualBlend += (targetBlend - ritualBlend) * Math.min(1, dtSec * 3.0)
      if (Math.abs(ritualBlend - targetBlend) < 0.002) ritualBlend = targetBlend

      const targetPoleX = ritualTarget.active && ritualTarget.centerX !== undefined ? ritualTarget.centerX : width * 0.56
      const targetPoleY = ritualTarget.active && ritualTarget.centerY !== undefined ? ritualTarget.centerY : height * 0.25
      const poleEase = Math.min(1, dtSec * (ritualTarget.active ? 5.0 : 2.8))
      poleX += (targetPoleX - poleX) * poleEase
      poleY += (targetPoleY - poleY) * poleEase

      if (ritualTarget.active) {
        const targetCoreR = ritualTarget.coreRadius ?? 46
        const targetSlotR = ritualTarget.slotRadius ?? 190
        smoothedCoreR += (targetCoreR - smoothedCoreR) * Math.min(1, dtSec * 8)
        smoothedSlotR += (targetSlotR - smoothedSlotR) * Math.min(1, dtSec * 8)
      }

      const targetSpeed = ritualTarget.active ? RITUAL_DRIFT_DEG_PER_SEC : CELESTIAL_DRIFT_DEG_PER_SEC
      driftSpeed += (targetSpeed - driftSpeed) * Math.min(1, dtSec * 2.2)
      celestialAngleDeg = (celestialAngleDeg + dtSec * driftSpeed) % 360

      drawCelestialVault(ts, false)

      // 7. Diverse Living Meteors (Micro, Classic, Paired Twin, Rare Flaring Bolide)
      if (ts > nextMeteorAt) {
        const recentCount = pruneActivity(ts)
        spawnNaturalMeteor()
        nextMeteorAt = ts + computeMeteorCooldownMs(recentCount)
      }

      for (let i = meteors.length - 1; i >= 0; i--) {
        const m = meteors[i]
        const stepDist = m.speed * (dtSec * 60)
        m.x += Math.cos(m.angle) * stepDist
        m.y += Math.sin(m.angle) * stepDist
        m.traveled += stepDist

        const progress = m.traveled / m.maxDist
        const envelope = evaluateMeteorEnvelope(progress, m.flareAt, m.flareAmp)
        const curAlpha = m.peakAlpha * envelope
        const mPal = getMeteorPalette(m.tint, isDark)

        // Fragmentation embers trailing behind bright meteors / bolides
        if (progress < 0.9 && curAlpha > 0.28 && Math.random() < m.sparkChance) {
          const driftBack = 4 + Math.random() * 24
          const spread = (Math.random() - 0.5) * (m.kind === 'bolide' ? 7 : 3.5)
          m.sparks.push({
            x: m.x - Math.cos(m.angle) * driftBack + spread,
            y: m.y - Math.sin(m.angle) * driftBack + spread,
            vx: -Math.cos(m.angle) * (0.25 + Math.random() * 0.45) + (Math.random() - 0.5) * 0.25,
            vy: -Math.sin(m.angle) * (0.25 + Math.random() * 0.45) + 0.12,
            a: curAlpha * (m.kind === 'bolide' ? 0.72 : 0.48),
            r: (m.kind === 'bolide' ? 0.9 : 0.6) + Math.random() * 0.85,
            decay: 0.018 + Math.random() * 0.016,
          })
        }

        // Render fading ember wake
        for (let j = m.sparks.length - 1; j >= 0; j--) {
          const sp = m.sparks[j]
          sp.x += sp.vx
          sp.y += sp.vy
          sp.a -= sp.decay
          if (sp.a <= 0) {
            m.sparks.splice(j, 1)
          } else {
            ctx.beginPath()
            ctx.arc(sp.x, sp.y, sp.r, 0, Math.PI * 2)
            ctx.fillStyle = `rgba(${mPal.tail}, ${sp.a})`
            ctx.fill()
          }
        }

        if (progress >= 1 || m.x < -180 || m.x > width + 180 || m.y > height + 180) {
          if (m.sparks.length === 0) meteors.splice(i, 1)
          continue
        }

        const activeLen =
          Math.min(m.traveled, m.maxDist * m.tailRatio) * (0.35 + 0.65 * Math.min(1, progress / 0.35))
        const tailX = m.x - Math.cos(m.angle) * activeLen
        const tailY = m.y - Math.sin(m.angle) * activeLen

        const grad = ctx.createLinearGradient(tailX, tailY, m.x, m.y)
        grad.addColorStop(0, `rgba(${mPal.tail}, 0)`)
        grad.addColorStop(0.55, `rgba(${mPal.tail}, ${curAlpha * 0.36})`)
        grad.addColorStop(0.88, `rgba(${mPal.head}, ${curAlpha * 0.78})`)
        grad.addColorStop(1, `rgba(${mPal.head}, ${curAlpha})`)

        ctx.save()
        ctx.beginPath()
        ctx.moveTo(tailX, tailY)
        ctx.lineTo(m.x, m.y)
        ctx.strokeStyle = grad
        ctx.lineWidth = m.width * (0.65 + 0.55 * envelope)
        ctx.lineCap = 'round'
        ctx.stroke()

        const bloomR = m.headBloom * (0.7 + 0.65 * envelope)
        const hg = ctx.createRadialGradient(m.x, m.y, 0, m.x, m.y, bloomR)
        hg.addColorStop(0, `rgba(${mPal.head}, ${curAlpha * 0.95})`)
        hg.addColorStop(0.45, `rgba(${mPal.tail}, ${curAlpha * 0.32})`)
        hg.addColorStop(1, `rgba(${mPal.tail}, 0)`)
        ctx.fillStyle = hg
        ctx.beginPath()
        ctx.arc(m.x, m.y, bloomR, 0, Math.PI * 2)
        ctx.fill()
        ctx.restore()
      }

      animId = requestAnimationFrame(render)
    }

    animId = requestAnimationFrame(render)

    const onVisibility = () => {
      paused = document.hidden
    }
    document.addEventListener('visibilitychange', onVisibility)

    return () => {
      cancelAnimationFrame(animId)
      unsubscribeRitual()
      pendingTimers.forEach(t => clearTimeout(t))
      pendingTimers.clear()
      themeObserver.disconnect()
      document.removeEventListener('visibilitychange', onVisibility)
      window.removeEventListener('resize', handleResize)
      window.removeEventListener('pointerdown', onPointerDown)
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [])

  return (
    <canvas
      ref={canvasRef}
      className="xj-stars fixed inset-0 pointer-events-none w-full h-full"
      style={{ zIndex: 0 }}
      aria-hidden="true"
    />
  )
}
