'use client'

import { useState, useEffect } from 'react'
import { usePathname } from 'next/navigation'
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion'
import { useOptionalMasterChatActions } from '@/components/master/MasterChatContext'

/**
 * ScrollToTop — Option C ("極簡霧面露珠").
 *
 * Ultra-restrained 36×36px frosted dewdrop anchored cleanly at the natural
 * bottom-right corner (right-5/sm:right-6, bottom: max(1.5rem, safe-area)) now
 * that the global Xuanji Master trigger lives in the top Navbar instead of a
 * floating bottom-right FAB. Hidden on the minimalist homepage (/) and while
 * the Master panel is expanded so it never overlaps the right-hand drawer.
 */
export default function ScrollToTop() {
  const pathname = usePathname()
  const [visible, setVisible] = useState(false)
  const isHomePage = pathname === '/'
  const reduceMotion = useReducedMotion()
  const masterActions = useOptionalMasterChatActions()
  const isMasterExpanded = masterActions?.shape === 'expanded'

  useEffect(() => {
    if (isHomePage) {
      setVisible(false)
      return
    }
    const onScroll = () => setVisible(window.scrollY > 500)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [isHomePage])

  if (isHomePage) return null
  if (isMasterExpanded) return null

  return (
    <AnimatePresence>
      {visible && (
        <motion.button
          type="button"
          initial={{ opacity: 0, scale: 0.85, y: 6 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.85, y: 6 }}
          transition={{ duration: 0.22, ease: 'easeOut' }}
          whileHover={reduceMotion ? undefined : { y: -2 }}
          whileTap={reduceMotion ? undefined : { scale: 0.94 }}
          onClick={() => window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' })}
          className="fixed right-5 sm:right-6 z-30 w-9 h-9 rounded-full inline-flex items-center justify-center backdrop-blur-md border border-gold/15 bg-white/65 dark:bg-[#16161e]/55 text-[#968167] dark:text-[#9a9080] hover:bg-white/95 dark:hover:bg-[#16161e]/90 hover:border-gold/45 hover:text-[#8a6116] dark:hover:text-[#e5c278] shadow-[0_4px_14px_-6px_rgba(45,31,14,0.14)] dark:shadow-[0_4px_16px_-6px_rgba(0,0,0,0.5)] transition-colors duration-200 cursor-pointer group focus:outline-none focus-visible:ring-2 focus-visible:ring-gold/70"
          style={{ bottom: 'max(1.5rem, env(safe-area-inset-bottom))' }}
          aria-label="Scroll to top"
        >
          <svg
            width="15"
            height="15"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.65"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="transition-transform duration-200 group-hover:-translate-y-0.5"
            aria-hidden="true"
          >
            <line x1="6" y1="5.5" x2="18" y2="5.5" opacity="0.55" />
            <path d="M12 19V9.5" />
            <path d="M7.5 13.5L12 9L16.5 13.5" />
          </svg>
        </motion.button>
      )}
    </AnimatePresence>
  )
}
