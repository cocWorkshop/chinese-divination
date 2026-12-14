'use client'

/**
 * MasterChatWidget — global two-shape Xuanji Master chat.
 *
 *   Shape 1 (collapsed):  thin bar pinned to the bottom of every page with
 *                         just an input + send button. Tapping it expands.
 *                         Shows a "waiting for your reading..." status when
 *                         a pendingReading is active.
 *
 *   Shape 2 (expanded):   fullscreen overlay (z-50) with transcript, input,
 *                         and a collapse button.
 *
 * This file is the thin shell: it picks the shape, owns the cross-shape
 * memory-gate state, and renders the gate modal as an overlay above either
 * shape. Per-shape concerns live in widget/CollapsedBar.tsx and
 * widget/ExpandedView.tsx; bubble rendering and the modals are their own
 * files.
 *
 * Driven entirely by MasterChatContext. Not mounted for anonymous users
 * (the provider's `enabled` flag gates the render).
 */

import { useEffect, useRef, useState } from 'react'
import { usePathname } from 'next/navigation'
import { useMasterChat } from './MasterChatContext'
import { useLang } from '@/components/LanguageContext'
import { registerOverlay } from '@/lib/overlayStack'
import CollapsedBar, { type GateIntent } from './widget/CollapsedBar'
import ExpandedView from './widget/ExpandedView'
import MemoryGateModal from './widget/MemoryGateModal'

export default function MasterChatWidget() {
  const { lang } = useLang()
  const isEn = lang === 'en'
  const {
    enabled,
    shape,
    setShape,
    pendingReading,
    disclosureSeen,
    portraitEnabled,
    sendMessage,
    markDisclosureSeen,
    setPortraitEnabled,
  } = useMasterChat()

  // Memory-gate state: the Master widget requires memory to be enabled. Any
  // attempt to open/send while memory is off (or the disclosure hasn't been
  // seen) pops this gate. `gateIntent` captures what the user was trying to
  // do so the Enable branch can resume it (expand the widget, or send a
  // pending message).
  const needsMemoryGate = !portraitEnabled || !disclosureSeen
  const [gateIntent, setGateIntent] = useState<GateIntent | null>(null)
  const gateVisible = needsMemoryGate && gateIntent !== null

  // Track shape transitions so the collapsed trigger (FAB / bar) can reclaim
  // keyboard focus when the user dismisses the expanded overlay — but NOT on
  // initial page load, where stealing focus would be hostile.
  const prevShapeRef = useRef(shape)
  const returnedFromExpanded = prevShapeRef.current === 'expanded' && shape === 'collapsed'
  useEffect(() => {
    prevShapeRef.current = shape
  }, [shape])

  const pathname = usePathname()
  const isHomePage = pathname === '/'

  // Android hardware-back / browser back: dismiss the expanded overlay
  // before anything else consumes the gesture (AUD-12 / UX-13).
  useEffect(() => {
    if (shape !== 'expanded' || isHomePage) return
    return registerOverlay('master-expanded', () => setShape('collapsed'))
  }, [shape, setShape, isHomePage])

  // Hide the widget entirely on auth pages and on the home page ('/').
  // On '/', the full authenticated Master chat window is embedded directly as
  // Page 3 (#section-master) instead of floating as a bottom-right FAB/overlay.
  const isAuthPage = pathname === '/login' || pathname === '/register' || pathname === '/forgot-password'
  if (!enabled || isAuthPage || isHomePage) return null

  // Hide the collapsed entrance (bottom-right FAB or bar) on /divination because
  // the page already features the docked MasterEntryCard as its primary entrance.
  const isDivinationHub = pathname === '/divination'
  const isWorkspace = pathname?.startsWith('/divination') || pathname?.startsWith('/reading')

  const resolveGate = async (action: 'enable' | 'decline') => {
    const intent = gateIntent
    if (action === 'enable') {
      await setPortraitEnabled(true)
      await markDisclosureSeen()
      setGateIntent(null)
      if (intent?.kind === 'open') {
        setShape('expanded')
      } else if (intent?.kind === 'send') {
        setShape('expanded')
        sendMessage(intent.message)
      }
    } else {
      await setPortraitEnabled(false)
      await markDisclosureSeen()
      setGateIntent(null)
      // Collapse so the UI reflects the gated state — the expanded chat is
      // unusable while memory is off.
      setShape('collapsed')
    }
  }

  return (
    <>
      {shape === 'collapsed' ? (
        // Global Master entry now lives cleanly in the top Navbar (A3 hairline gold pill)
        // alongside page-native entrances (/, /divination, /reading/[id]) — no floating
        // bottom-right MasterFab clutter. Retain CollapsedBar solely when a pendingReading
        // handoff is active outside workspace/hub pages so the user can return to the form.
        isDivinationHub ? null : !isWorkspace && pendingReading ? (
          <CollapsedBar needsMemoryGate={needsMemoryGate} onRequestGate={setGateIntent} focusOnMount={returnedFromExpanded} />
        ) : null
      ) : (
        <ExpandedView needsMemoryGate={needsMemoryGate} gateVisible={gateVisible} onRequestGate={setGateIntent} />
      )}
      <MemoryGateModal
        visible={gateVisible}
        isEn={isEn}
        onResolve={(action) => { void resolveGate(action) }}
      />
    </>
  )
}
