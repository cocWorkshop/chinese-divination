'use client'

import { useEffect, useRef } from 'react'
import {
  BIG_DIPPER,
  CELESTIAL_DRIFT_DEG_PER_SEC,
  ECLIPTIC_MANSIONS,
  computeMeteorCooldownMs,
  createMeteorSpec,
  evaluateMeteorEnvelope,
  generateFieldStars,
  getCurrentSolarLongitudeDeg,
  projectEclipticPoint,
  type MeteorSpec,
  type MeteorTint,
} from '@/lib/celestialSky'

interface SkyPalette {
  goldPalette: readonly [number, number, number][]
  pearlPalette: readonly [number, number, number][]
  antares: readonly [number, number, number]
  vega: readonly [number, number, number]
  lineColor: string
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
  lineAlpha: 0.15,
  eclipticAlpha: 0.19,
  ringAlpha: 0.085,
  labelColor: 'rgba(128, 90, 16, 0.36)',
}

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

/**
 * Global Ancient Chinese Astronomy celestial sky canvas.
 *
 * Mounted once in root layout (`fixed inset-0 z-0 pointer-events-none`) so the
 * celestial vault — Polaris, Big Dipper, 23.44° Ecliptic belt, 28-Mansion
 * asterisms, and diverse meteors — flows serenely across every route.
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
    const baseSolarLon = getCurrentSolarLongitudeDeg()
    let celestialAngleDeg = baseSolarLon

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

      // Pull the next scheduled meteor sooner as user activity intensifies
      const targetNext = now + computeMeteorCooldownMs(recentCount)
      if (targetNext < nextMeteorAt) {
        nextMeteorAt = targetNext
      }

      // On active bursts (>= 2 recent actions, every 2nd click or rapid cadence), spawn a responsive meteor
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

    const drawCelestialVault = (ts: number, staticMode: boolean) => {
      const pal = isDark ? DARK_PALETTE : LIGHT_PALETTE
      ctx.clearRect(0, 0, width, height)

      const maxDim = Math.max(width, height)
      const minDim = Math.min(width, height)
      const poleX = width * 0.56
      const poleY = height * 0.25
      const domeAngleRad = -(celestialAngleDeg * Math.PI) / 180

      // 1. Subtle Suzhou Astronomical Chart Rings (紫微垣外規 & 天赤道規)
      ctx.save()
      ctx.strokeStyle = `rgba(${pal.lineColor}, ${pal.ringAlpha})`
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
      ctx.strokeStyle = `rgba(${pal.lineColor}, ${pal.eclipticAlpha})`
      ctx.lineWidth = 1
      ctx.setLineDash([4, 6])
      ctx.stroke()
      ctx.setLineDash([])

      // 24 Solar-Term hairline ticks along the Ecliptic
      ctx.strokeStyle = `rgba(${pal.lineColor}, ${pal.eclipticAlpha * 1.1})`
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
        ctx.strokeStyle = `rgba(${pal.lineColor}, 0.42)`
        ctx.lineWidth = 1
        ctx.stroke()
        drawStar(sunPt.x, sunPt.y, 2.1, pal.goldPalette[0], 0.82, true)
      }
      ctx.restore()

      // 3. Co-Rotating Background Field Stars with harmonic twinkle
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

      // 4. Polaris (北極紫微) + Revolving Big Dipper (北斗七星)
      drawStar(poleX, poleY, 2.4, pal.goldPalette[0], isDark ? 0.90 : 0.80, true)

      const dipPts = BIG_DIPPER.stars.map(st => ({
        x: poleX + Math.cos(st.a + domeAngleRad) * (st.r * minDim),
        y: poleY + Math.sin(st.a + domeAngleRad) * (st.r * minDim),
        mag: st.mag,
      }))
      ctx.save()
      ctx.strokeStyle = `rgba(${pal.lineColor}, ${pal.lineAlpha * 1.15})`
      ctx.lineWidth = 0.85
      BIG_DIPPER.edges.forEach(([u, v]) => {
        ctx.beginPath()
        ctx.moveTo(dipPts[u].x, dipPts[u].y)
        ctx.lineTo(dipPts[v].x, dipPts[v].y)
        ctx.stroke()
      })
      ctx.restore()

      dipPts.forEach((p, idx) => {
        const tw = staticMode ? 0.78 : 0.72 + 0.2 * Math.sin(ts * 0.0016 + idx)
        drawStar(p.x, p.y, p.mag, pal.goldPalette[idx % pal.goldPalette.length], tw, p.mag >= 1.9)
      })

      ctx.font = '11px "Noto Serif TC", "Songti TC", serif'
      ctx.fillStyle = pal.labelColor
      ctx.fillText('北極', poleX + 8, poleY + 4)
      ctx.fillText(BIG_DIPPER.name, dipPts[3].x + 10, dipPts[3].y - 8)

      // 5. Four Symbols / 28-Mansion Asterisms Drifting Along the Ecliptic
      ECLIPTIC_MANSIONS.forEach((m, mIdx) => {
        const pts = m.stars.map(st => ({
          ...projectEclipticPoint(m.lon + st.dl, st.db, celestialAngleDeg, poleX, poleY, maxDim, width, height),
          mag: st.mag,
          tint: st.tint,
        }))
        if (!pts.some(p => p.visible)) return

        ctx.save()
        ctx.strokeStyle = `rgba(${pal.lineColor}, ${pal.lineAlpha})`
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
          const tw = staticMode
            ? 0.74
            : (isDark ? 0.72 : 0.66) + 0.22 * Math.sin(ts * 0.0014 + mIdx * 1.9 + idx)
          drawStar(p.x, p.y, p.mag, rgb, tw, p.mag >= 2.2)
        })

        if (pts[0].visible) {
          ctx.font = '11px "Noto Serif TC", "Songti TC", serif'
          ctx.fillStyle = pal.labelColor
          ctx.fillText(m.name, pts[0].x + 9, pts[0].y - 8)
        }
      })
    }

    const themeObserver = new MutationObserver(() => {
      isDark = document.documentElement.classList.contains('dark')
      if (prefersReduced) drawCelestialVault(performance.now(), true)
    })
    themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] })

    const handleResize = () => {
      syncSize()
      if (prefersReduced) drawCelestialVault(performance.now(), true)
    }
    window.addEventListener('resize', handleResize)

    // Quiet static celestial chart when reduced motion is preferred
    if (prefersReduced) {
      drawCelestialVault(performance.now(), true)
      return () => {
        themeObserver.disconnect()
        window.removeEventListener('resize', handleResize)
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

      // Serene meditative celestial rotation (0.08 deg/s)
      celestialAngleDeg = (celestialAngleDeg + dtSec * CELESTIAL_DRIFT_DEG_PER_SEC) % 360

      drawCelestialVault(ts, false)

      // 6. Diverse Living Meteors (Micro, Classic, Paired Twin, Rare Flaring Bolide)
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
