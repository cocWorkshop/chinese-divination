'use client'

import { useRef, useState, useEffect, type ReactNode } from 'react'
import { motion, useScroll, useTransform, useSpring, useReducedMotion } from 'framer-motion'

const NAV_HEIGHT = 64

let activeAnimationFrame: number | null = null
let isProgrammaticScroll = false

/**
 * Computes the scrollTop that centers `el` cleanly within the viewport below the fixed navbar.
 */
export function getCenteredSectionScrollTop(el: HTMLElement): number {
  const rect = el.getBoundingClientRect()
  const elTop = rect.top + window.scrollY
  const availableHeight = Math.max(0, window.innerHeight - NAV_HEIGHT)
  if (rect.height < availableHeight) {
    return Math.max(0, Math.round(elTop - NAV_HEIGHT - (availableHeight - rect.height) / 2))
  }
  return Math.max(0, Math.round(elTop - NAV_HEIGHT))
}

/**
 * Cancels any in-flight magnetic scroll animation.
 */
export function cancelMagneticScroll(): void {
  if (activeAnimationFrame !== null) {
    window.cancelAnimationFrame(activeAnimationFrame)
    activeAnimationFrame = null
  }
  isProgrammaticScroll = false
}

/**
 * Animates window.scrollY to `targetY` with a magnetic ease-out curve
 * (fast initial pull, silky damped deceleration into center).
 */
export function magneticScrollToY(targetY: number, durationMs = 680): void {
  if (typeof window === 'undefined') return
  cancelMagneticScroll()

  const startY = window.scrollY
  const maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight)
  const clampedTarget = Math.min(maxScroll, Math.max(0, targetY))
  const delta = clampedTarget - startY

  if (Math.abs(delta) < 2) {
    window.scrollTo(0, clampedTarget)
    return
  }

  const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  if (reduced) {
    window.scrollTo(0, clampedTarget)
    return
  }

  isProgrammaticScroll = true
  const startTime = performance.now()

  const tick = (now: number) => {
    const elapsed = now - startTime
    const progress = Math.min(1, elapsed / durationMs)
    // Quartic ease-out: decisive initial glide + magnetic settle
    const eased = 1 - Math.pow(1 - progress, 4)
    window.scrollTo(0, startY + delta * eased)

    if (progress < 1) {
      activeAnimationFrame = window.requestAnimationFrame(tick)
    } else {
      window.scrollTo(0, clampedTarget)
      activeAnimationFrame = null
      isProgrammaticScroll = false
    }
  }

  activeAnimationFrame = window.requestAnimationFrame(tick)
}

/**
 * Smoothly magnet-glides the viewport so `sectionId` is centered below the navbar.
 */
export function magneticScrollToSection(sectionId: string, durationMs = 680): boolean {
  if (typeof document === 'undefined') return false
  const el = document.getElementById(sectionId)
  if (!el) return false
  magneticScrollToY(getCenteredSectionScrollTop(el), durationMs)
  return true
}

/**
 * Checks whether an event target lives inside an independently scrollable
 * element (such as the Master chat transcript) that can still scroll in `direction`.
 */
function canAncestorScroll(target: EventTarget | null, deltaY: number): boolean {
  if (!(target instanceof HTMLElement)) return false
  let node: HTMLElement | null = target
  while (node && node !== document.body && node !== document.documentElement) {
    const style = window.getComputedStyle(node)
    const overflowY = style.overflowY
    const isScrollable = overflowY === 'auto' || overflowY === 'scroll'
    if (isScrollable && node.scrollHeight > node.clientHeight + 2) {
      if (deltaY > 0 && node.scrollTop + node.clientHeight < node.scrollHeight - 2) {
        return true
      }
      if (deltaY < 0 && node.scrollTop > 2) {
        return true
      }
    }
    node = node.parentElement
  }
  return false
}

/**
 * Enables magnetic full-page glide between homepage sections:
 *  - A slight mouse-wheel tick or gentle trackpad swipe smoothly glides and
 *    centers the next/previous section in the viewport.
 *  - Leaves inner scroll containers (Master chat transcript), open modals,
 *    and footer scrolling completely unobstructed.
 *  - Automatically falls back to native scrolling on tall/narrow mobile layouts
 *    or when `prefers-reduced-motion` is enabled.
 */
export function useMagneticPageSnap(sectionIds: readonly string[]): void {
  const prefersReducedMotion = useReducedMotion()

  useEffect(() => {
    if (typeof window === 'undefined' || prefersReducedMotion || sectionIds.length < 2) {
      return
    }

    let lockUntil = 0
    let idleTimer: ReturnType<typeof setTimeout> | null = null
    let wheelAccum = 0
    let wheelResetTimer: ReturnType<typeof setTimeout> | null = null

    const getSections = () =>
      sectionIds
        .map((id) => document.getElementById(id))
        .filter((el): el is HTMLElement => el !== null)

    const findNearestIndex = (sections: HTMLElement[]): number => {
      const viewportCenter = window.scrollY + NAV_HEIGHT + (window.innerHeight - NAV_HEIGHT) / 2
      let bestIdx = 0
      let bestDist = Infinity
      sections.forEach((el, idx) => {
        const rect = el.getBoundingClientRect()
        const center = rect.top + window.scrollY + rect.height / 2
        const dist = Math.abs(center - viewportCenter)
        if (dist < bestDist) {
          bestDist = dist
          bestIdx = idx
        }
      })
      return bestIdx
    }

    const handleWheel = (e: WheelEvent) => {
      if (e.ctrlKey || e.metaKey) return
      // Never interfere while a modal/dialog is open
      if (document.querySelector('[aria-modal="true"]')) return
      // Never hijack inner scrollable containers (e.g. Master chat transcript)
      if (canAncestorScroll(e.target, e.deltaY)) return

      const sections = getSections()
      if (sections.length < 2) return

      const now = performance.now()
      if (now < lockUntil || isProgrammaticScroll) {
        e.preventDefault()
        return
      }

      const currentIdx = findNearestIndex(sections)
      const currentEl = sections[currentIdx]
      const currentRect = currentEl.getBoundingClientRect()
      const availableH = window.innerHeight - NAV_HEIGHT

      // If the active section is taller than the viewport (e.g. Perpetual Almanac or stacked mobile cards),
      // let the user scroll natively through it until reaching its boundary.
      if (currentRect.height > availableH + 16) {
        if (e.deltaY > 0 && currentRect.bottom > window.innerHeight + 12) return
        if (e.deltaY < 0 && currentRect.top < NAV_HEIGHT - 12) return
      }

      const lastEl = sections[sections.length - 1]
      const lastTargetY = getCenteredSectionScrollTop(lastEl)

      // Allow scrolling naturally down past the last page to read the disclaimer & footer
      if (currentIdx === sections.length - 1 && e.deltaY > 0) {
        return
      }

      // If currently resting below the last page (in disclaimer/footer) and scrolling up,
      // magnet-pull smoothly back to the last page center.
      if (e.deltaY < 0 && window.scrollY > lastTargetY + 24) {
        e.preventDefault()
        lockUntil = now + 720
        magneticScrollToY(lastTargetY, 620)
        return
      }

      // At very top scrolling further up — let browser handle normally
      if (currentIdx === 0 && e.deltaY < 0 && window.scrollY <= 4) {
        return
      }

      e.preventDefault()

      // Accumulate small trackpad micro-deltas; a single mouse notch (~100px) triggers immediately
      wheelAccum += e.deltaY
      if (wheelResetTimer) clearTimeout(wheelResetTimer)
      wheelResetTimer = setTimeout(() => {
        wheelAccum = 0
      }, 140)

      if (Math.abs(wheelAccum) < 16) return

      const direction = wheelAccum > 0 ? 1 : -1
      wheelAccum = 0
      const nextIdx = Math.max(0, Math.min(sections.length - 1, currentIdx + direction))

      if (nextIdx !== currentIdx) {
        lockUntil = now + 760
        magneticScrollToY(getCenteredSectionScrollTop(sections[nextIdx]), 680)
      } else {
        // Gently re-center the current section if slightly offset
        const targetY = getCenteredSectionScrollTop(sections[currentIdx])
        if (Math.abs(window.scrollY - targetY) > 6) {
          lockUntil = now + 520
          magneticScrollToY(targetY, 460)
        }
      }
    }

    // Touch / scrollbar-drag magnetic settle once manual scrolling stops between pages
    const handleScroll = () => {
      if (isProgrammaticScroll) return
      if (idleTimer) clearTimeout(idleTimer)
      idleTimer = setTimeout(() => {
        if (isProgrammaticScroll || document.querySelector('[aria-modal="true"]')) return
        const sections = getSections()
        if (sections.length < 2) return
        const lastTargetY = getCenteredSectionScrollTop(sections[sections.length - 1])
        // Don't snap away if the user deliberately scrolled down to the disclaimer/footer
        if (window.scrollY > lastTargetY + 36) return

        const nearestIdx = findNearestIndex(sections)
        const nearestEl = sections[nearestIdx]
        const availableH = window.innerHeight - NAV_HEIGHT
        if (nearestEl.getBoundingClientRect().height > availableH + 16) return

        const targetY = getCenteredSectionScrollTop(nearestEl)
        const distance = Math.abs(window.scrollY - targetY)
        if (distance > 12 && distance < availableH * 0.48) {
          magneticScrollToY(targetY, 480)
        }
      }, 180)
    }

    // Keyboard PageDown / PageUp magnetic navigation (ignored when typing in inputs)
    const handleKeyDown = (e: KeyboardEvent) => {
      const active = document.activeElement
      if (
        active instanceof HTMLInputElement ||
        active instanceof HTMLTextAreaElement ||
        (active instanceof HTMLElement && active.isContentEditable)
      ) {
        return
      }
      if (e.key !== 'PageDown' && e.key !== 'PageUp') return
      if (document.querySelector('[aria-modal="true"]')) return

      const sections = getSections()
      if (sections.length < 2) return
      const currentIdx = findNearestIndex(sections)
      const direction = e.key === 'PageDown' ? 1 : -1
      const nextIdx = currentIdx + direction
      if (nextIdx < 0 || nextIdx >= sections.length) return

      e.preventDefault()
      lockUntil = performance.now() + 720
      magneticScrollToY(getCenteredSectionScrollTop(sections[nextIdx]), 660)
    }

    window.addEventListener('wheel', handleWheel, { passive: false })
    window.addEventListener('scroll', handleScroll, { passive: true })
    window.addEventListener('keydown', handleKeyDown)

    return () => {
      window.removeEventListener('wheel', handleWheel)
      window.removeEventListener('scroll', handleScroll)
      window.removeEventListener('keydown', handleKeyDown)
      if (idleTimer) clearTimeout(idleTimer)
      if (wheelResetTimer) clearTimeout(wheelResetTimer)
      cancelMagneticScroll()
    }
  }, [sectionIds, prefersReducedMotion])
}

export interface ScrollDownCueProps {
  targetId: string
  ariaLabel: string
}

/**
 * Minimal breathing downward chevron anchored to the bottom of a page partition.
 */
export function ScrollDownCue({ targetId, ariaLabel }: ScrollDownCueProps) {
  const prefersReducedMotion = useReducedMotion()

  return (
    <motion.button
      type="button"
      onClick={() => magneticScrollToSection(targetId)}
      aria-label={ariaLabel}
      animate={prefersReducedMotion ? undefined : { opacity: [0.28, 0.85, 0.28] }}
      transition={
        prefersReducedMotion
          ? undefined
          : { duration: 2.4, repeat: Infinity, ease: 'easeInOut' }
      }
      className="absolute bottom-4 sm:bottom-5 left-1/2 -translate-x-1/2 z-20 p-2 text-gold hover:opacity-100 transition-opacity cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-gold/70 rounded-full"
    >
      <svg
        width="18"
        height="18"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <polyline points="6 9 12 15 18 9" />
      </svg>
    </motion.button>
  )
}

export interface ScrollSectionProps {
  id: string
  maxWidthClass?: string
  /** Slightly tighter top/bottom padding for dense full-viewport modules like the Perpetual Almanac. */
  compactPadding?: boolean
  nextSectionId?: string
  nextSectionAriaLabel?: string
  /** Optional edge-to-edge footer docked cleanly inside the bottom of the final section (adds zero extra page height). */
  footer?: ReactNode
  children: ReactNode
}

/**
 * Full-viewport centered homepage partition wrapper with scroll-driven magnetic entrance.
 */
export function ScrollSection({
  id,
  maxWidthClass = 'max-w-5xl',
  compactPadding = false,
  nextSectionId,
  nextSectionAriaLabel,
  footer,
  children,
}: ScrollSectionProps) {
  const sectionRef = useRef<HTMLElement>(null)
  const prefersReducedMotion = useReducedMotion()

  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ['start 0.95', 'start 0.22'],
  })

  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 180,
    damping: 28,
    mass: 0.28,
  })

  const y = useTransform(smoothProgress, [0, 1], [44, 0])
  const opacity = useTransform(smoothProgress, [0, 0.85, 1], [0.22, 0.98, 1])
  const scale = useTransform(smoothProgress, [0, 1], [0.97, 1])

  if (footer) {
    return (
      <section
        id={id}
        ref={sectionRef}
        className="relative min-h-[calc(100vh-4rem)] flex flex-col scroll-mt-16"
      >
        <div className={`flex-1 flex flex-col justify-center w-full ${maxWidthClass} mx-auto px-4 pt-6 pb-4 sm:pt-8 sm:pb-6`}>
          <motion.div
            style={prefersReducedMotion ? undefined : { y, opacity, scale }}
            className="will-change-transform w-full"
          >
            {children}
          </motion.div>
        </div>
        {footer}
      </section>
    )
  }

  const paddingClass = compactPadding
    ? 'pt-5 pb-12 sm:pt-6 sm:pb-14'
    : 'pt-10 pb-14 sm:pt-12 sm:pb-16'

  return (
    <section
      id={id}
      ref={sectionRef}
      className={`relative min-h-[calc(100vh-4rem)] flex flex-col justify-center ${paddingClass} px-4 ${maxWidthClass} mx-auto scroll-mt-16`}
    >
      <motion.div
        style={prefersReducedMotion ? undefined : { y, opacity, scale }}
        className="will-change-transform w-full"
      >
        {children}
      </motion.div>

      {nextSectionId && (
        <ScrollDownCue
          targetId={nextSectionId}
          ariaLabel={nextSectionAriaLabel || 'Scroll down'}
        />
      )}
    </section>
  )
}

export interface HeroParallaxProps {
  children: ReactNode
}

/**
 * Wraps the opening Page 1 content so scrolling down gently lifts and softens
 * it while Page 2 magnet-glides into center.
 */
export function HeroParallax({ children }: HeroParallaxProps) {
  const heroRef = useRef<HTMLDivElement>(null)
  const prefersReducedMotion = useReducedMotion()

  const { scrollYProgress } = useScroll({
    target: heroRef,
    offset: ['start start', 'end start'],
  })

  const y = useTransform(scrollYProgress, [0, 1], [0, -36])
  const opacity = useTransform(scrollYProgress, [0, 0.85, 1], [1, 0.45, 0.18])
  const scale = useTransform(scrollYProgress, [0, 1], [1, 0.97])

  return (
    <div ref={heroRef} className="w-full relative z-10">
      <motion.div
        style={prefersReducedMotion ? undefined : { y, opacity, scale }}
        className="will-change-transform"
      >
        {children}
      </motion.div>
    </div>
  )
}

export interface NavPartition {
  id: string
  ariaLabel: string
}

/**
 * Minimal dot-only vertical indicator rail on xl+ desktop viewports.
 * Highlights the active page dot and glides magnetically to any page on click.
 */
export function SectionNavRail({ partitions }: { partitions: NavPartition[] }) {
  const [activeId, setActiveId] = useState(partitions[0]?.id ?? '')

  useEffect(() => {
    if (typeof window === 'undefined' || typeof IntersectionObserver === 'undefined') return

    const elements = partitions
      .map((p) => document.getElementById(p.id))
      .filter((el): el is HTMLElement => el !== null)
    if (elements.length === 0) return

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)
        if (visible[0]?.target?.id) {
          setActiveId(visible[0].target.id)
        }
      },
      {
        rootMargin: '-25% 0px -35% 0px',
        threshold: [0.1, 0.35, 0.65],
      },
    )

    elements.forEach((el) => observer.observe(el))
    return () => observer.disconnect()
  }, [partitions])

  return (
    <nav
      aria-label="Page sections"
      className="fixed right-5 top-1/2 -translate-y-1/2 z-30 hidden xl:flex flex-col items-center gap-3.5"
    >
      {partitions.map((p) => {
        const isActive = activeId === p.id
        return (
          <button
            key={p.id}
            type="button"
            onClick={() => magneticScrollToSection(p.id)}
            aria-label={p.ariaLabel}
            aria-current={isActive ? 'location' : undefined}
            className="p-1.5 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-gold/70 rounded-full"
          >
            <span
              className={`block rounded-full transition-all duration-300 ${
                isActive
                  ? 'w-2.5 h-2.5 bg-gold shadow-[0_0_10px_rgba(212,168,83,0.65)]'
                  : 'w-1.5 h-1.5 bg-gold/30 hover:bg-gold/70'
              }`}
            />
          </button>
        )
      })}
    </nav>
  )
}
