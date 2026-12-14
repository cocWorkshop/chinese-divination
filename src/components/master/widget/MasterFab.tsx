'use client'

import { useEffect, useRef } from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import { useLang } from '@/components/LanguageContext'
import { useMasterChat } from '../MasterChatContext'
import type { GateIntent } from './CollapsedBar'
import { T } from '@/lib/i18n'

interface Props {
  needsMemoryGate: boolean
  onRequestGate: (intent: GateIntent) => void
  /** Reclaim keyboard focus on mount — set when the user just collapsed the expanded view. */
  focusOnMount?: boolean
}

/**
 * Collapsed Master entry as a bottom-right floating action button.
 *
 * S2 Studio Design ("日蝕流金琉璃"):
 *   - Domed liquid-crystal cabochon adapting to Light (alabaster pearl glass)
 *     and Dark (smoked obsidian glass) sanctuary themes.
 *   - Continuous 1.5px gliding conic-gradient champagne-gold eclipse rim
 *     (accelerating gently on hover; paused under prefers-reduced-motion).
 *   - Breathing bottom-right warm golden caustic refraction + mouse-tracking
 *     internal specular reflection.
 *   - Brushed metallic gold modern Songti (`font-serif`) 「玄」 centered inside.
 */
export default function MasterFab({ needsMemoryGate, onRequestGate, focusOnMount }: Props) {
  const { lang } = useLang()
  const { setShape, widgetOpener } = useMasterChat()
  const buttonRef = useRef<HTMLButtonElement>(null)
  const reduceMotion = useReducedMotion()

  useEffect(() => {
    if (focusOnMount) buttonRef.current?.focus()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const handleOpen = () => {
    if (needsMemoryGate) {
      onRequestGate({ kind: 'open' })
      return
    }
    setShape('expanded')
  }

  const handleMouseMove = (e: React.MouseEvent<HTMLButtonElement>) => {
    const el = buttonRef.current
    if (!el) return
    const rect = el.getBoundingClientRect()
    const x = (((e.clientX - rect.left) / rect.width) * 100).toFixed(1)
    const y = (((e.clientY - rect.top) / rect.height) * 100).toFixed(1)
    el.style.setProperty('--mx', `${x}%`)
    el.style.setProperty('--my', `${y}%`)
  }

  const handleMouseLeave = () => {
    const el = buttonRef.current
    if (!el) return
    el.style.setProperty('--mx', '30%')
    el.style.setProperty('--my', '22%')
  }

  return (
    <div
      className="fixed right-5 sm:right-6 z-40 flex flex-col items-center gap-1.5 group"
      style={{ bottom: 'max(1.5rem, env(safe-area-inset-bottom))' }}
    >
      {/* Hover label — reveals the Master's greeting without a permanent bar */}
      <div
        className="hidden sm:block absolute right-[4.25rem] bottom-2 whitespace-nowrap text-sm font-serif px-3 py-1.5 rounded-xl pointer-events-none opacity-0 translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 transition-all duration-200"
        style={{
          backgroundColor: 'var(--nav-bg)',
          color: 'var(--gold)',
          border: '1px solid var(--border-gold)',
          backdropFilter: 'blur(8px)',
        }}
      >
        {widgetOpener}
      </div>

      <motion.button
        ref={buttonRef}
        type="button"
        onClick={handleOpen}
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
        initial={{ scale: 0.8, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{
          scale: { type: 'spring', stiffness: 280, damping: 22 },
          opacity: { duration: 0.25 },
        }}
        whileHover={reduceMotion ? undefined : { y: -3, scale: 1.05 }}
        whileTap={reduceMotion ? undefined : { y: -1, scale: 0.97 }}
        title={widgetOpener}
        aria-label={T(lang, '展開玄機大師對話', 'Open Master Xuanji chat')}
        className={`master-fab-eclipse relative w-[52px] h-[52px] rounded-full inline-flex items-center justify-center cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-gold/80 focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--bg-primary)] ${
          reduceMotion ? 'master-fab-static' : ''
        }`}
      >
        <span className="master-fab-core">
          <span className="master-fab-dome" aria-hidden="true" />
          <span className="master-fab-caustic" aria-hidden="true" />
          <span className="master-fab-spec" aria-hidden="true" />
          <span className="master-fab-glyph font-serif" aria-hidden="true">
            玄
          </span>
        </span>
      </motion.button>

      <style jsx global>{`
        @property --master-eclipse-angle {
          syntax: '<angle>';
          initial-value: 0deg;
          inherits: false;
        }

        @keyframes masterEclipseSpin {
          to {
            --master-eclipse-angle: 360deg;
          }
        }

        @keyframes masterCausticBreathe {
          0%, 100% {
            opacity: 0.56;
            transform: translate(0px, 0px) scale(1);
          }
          50% {
            opacity: 0.94;
            transform: translate(-2px, -2px) scale(1.08);
          }
        }

        .master-fab-eclipse {
          --mx: 30%;
          --my: 22%;
          background: conic-gradient(
            from var(--master-eclipse-angle),
            rgba(191, 160, 101, 0.28) 0%,
            rgba(191, 160, 101, 0.35) 55%,
            rgba(218, 174, 86, 0.86) 78%,
            rgba(255, 240, 198, 1) 88%,
            rgba(176, 132, 46, 0.85) 95%,
            rgba(191, 160, 101, 0.28) 100%
          );
          box-shadow:
            0 10px 26px -6px rgba(96, 68, 22, 0.28),
            0 3px 10px -3px rgba(154, 118, 52, 0.2),
            0 0 0 0.5px rgba(166, 123, 40, 0.22);
          animation: masterEclipseSpin 5.5s linear infinite;
          transition: box-shadow 0.3s ease;
        }

        .master-fab-eclipse:hover {
          animation-duration: 2.8s;
          box-shadow:
            0 14px 32px -6px rgba(132, 92, 24, 0.36),
            0 0 22px -4px rgba(212, 168, 83, 0.38);
        }

        .dark .master-fab-eclipse {
          background: conic-gradient(
            from var(--master-eclipse-angle),
            rgba(212, 168, 83, 0.16) 0%,
            rgba(212, 168, 83, 0.22) 55%,
            rgba(232, 186, 92, 0.86) 78%,
            rgba(255, 244, 210, 1) 88%,
            rgba(212, 168, 83, 0.72) 96%,
            rgba(212, 168, 83, 0.16) 100%
          );
          box-shadow:
            0 12px 30px -6px rgba(0, 0, 0, 0.8),
            0 0 22px -6px rgba(212, 168, 83, 0.34);
        }

        .dark .master-fab-eclipse:hover {
          box-shadow:
            0 14px 34px -6px rgba(0, 0, 0, 0.88),
            0 0 30px -3px rgba(212, 168, 83, 0.56);
        }

        .master-fab-static {
          animation: none !important;
        }

        .master-fab-core {
          position: absolute;
          inset: 1.5px;
          border-radius: 9999px;
          overflow: hidden;
          display: flex;
          align-items: center;
          justify-content: center;
          background: radial-gradient(
            circle at 30% 22%,
            rgba(255, 255, 255, 0.98) 0%,
            rgba(250, 246, 236, 0.92) 48%,
            rgba(239, 230, 210, 0.96) 100%
          );
          box-shadow:
            inset 0 2.5px 5px rgba(255, 255, 255, 0.98),
            inset 0 -4px 8px rgba(182, 146, 82, 0.26),
            inset 1px 0 3px rgba(255, 255, 255, 0.7);
        }

        .dark .master-fab-core {
          background: radial-gradient(
            circle at 30% 20%,
            rgba(44, 42, 54, 0.96) 0%,
            rgba(20, 20, 28, 0.98) 55%,
            rgba(12, 12, 18, 1) 100%
          );
          box-shadow:
            inset 0 2px 4px rgba(255, 235, 185, 0.22),
            inset 0 -5px 10px rgba(212, 168, 83, 0.18),
            inset 0 0 12px rgba(0, 0, 0, 0.65);
        }

        .master-fab-dome {
          position: absolute;
          top: 3px;
          left: 7px;
          right: 7px;
          height: 18px;
          border-radius: 9999px;
          pointer-events: none;
          background: linear-gradient(180deg, rgba(255, 255, 255, 0.92) 0%, rgba(255, 255, 255, 0) 100%);
        }

        .dark .master-fab-dome {
          background: linear-gradient(180deg, rgba(255, 244, 214, 0.16) 0%, rgba(255, 255, 255, 0) 100%);
        }

        .master-fab-caustic {
          position: absolute;
          right: -4px;
          bottom: -4px;
          width: 34px;
          height: 34px;
          border-radius: 50%;
          pointer-events: none;
          filter: blur(5px);
          background: radial-gradient(
            circle,
            rgba(226, 178, 84, 0.52) 0%,
            rgba(212, 168, 83, 0.14) 55%,
            transparent 75%
          );
          animation: masterCausticBreathe 4.2s ease-in-out infinite;
        }

        .dark .master-fab-caustic {
          background: radial-gradient(
            circle,
            rgba(235, 188, 92, 0.44) 0%,
            rgba(212, 168, 83, 0.12) 55%,
            transparent 75%
          );
        }

        .master-fab-static .master-fab-caustic {
          animation: none !important;
        }

        .master-fab-spec {
          position: absolute;
          inset: 0;
          border-radius: inherit;
          pointer-events: none;
          background: radial-gradient(
            circle 24px at var(--mx) var(--my),
            rgba(255, 240, 198, 0.52),
            transparent 72%
          );
          opacity: 0;
          transition: opacity 0.22s ease;
        }

        .dark .master-fab-spec {
          background: radial-gradient(
            circle 24px at var(--mx) var(--my),
            rgba(246, 212, 134, 0.34),
            transparent 72%
          );
        }

        .master-fab-eclipse:hover .master-fab-spec {
          opacity: 1;
        }

        .master-fab-glyph {
          position: relative;
          z-index: 3;
          font-size: 22px;
          line-height: 1;
          font-weight: 500;
          user-select: none;
          background-image: linear-gradient(155deg, #b89143 0%, #87611b 48%, #c49a48 100%);
          -webkit-background-clip: text;
          background-clip: text;
          color: transparent;
          filter: drop-shadow(0 1.5px 2px rgba(96, 68, 22, 0.24));
          transition: transform 0.28s ease;
        }

        .dark .master-fab-glyph {
          background-image: linear-gradient(155deg, #fff0c4 0%, #e2ba68 50%, #b88b36 100%);
          filter: drop-shadow(0 2px 5px rgba(212, 168, 83, 0.42));
        }

        .master-fab-eclipse:hover .master-fab-glyph {
          transform: scale(1.06);
        }
      `}</style>
    </div>
  )
}
