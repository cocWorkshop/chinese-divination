import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

function readSrc(relPath: string): string {
  return readFileSync(resolve(process.cwd(), relPath), 'utf8')
}

describe('Unified Divination Form Layout, Master Icon & Interactive Sky Guards', () => {
  it('uses compact horizontal header in DivinationFlow with top-left minimal BackButton, desktop optical vertical centering, and no oversized stacked 64px icon box', () => {
    const flow = readSrc('src/app/divination/[type]/DivinationFlow.tsx')
    expect(flow).toContain('w-full md:my-auto md:pb-8')
    expect(flow).toContain('flex flex-wrap items-center gap-3 mb-5')
    expect(flow).toContain('<BackButton fallbackHref="/divination" />')
    expect(flow).toContain('w-8 h-8 rounded-lg')
    expect(flow).not.toContain('w-16 h-16 rounded-2xl')
    expect(flow).not.toContain('text-center mb-8 sm:mb-10')
  })

  it('eliminates nested card-in-card borders inside DivinationForm across all 7 divination forms', () => {
    const formShell = readSrc('src/app/divination/[type]/forms/DivinationForm.tsx')
    const formSection = readSrc('src/app/divination/[type]/forms/fields/FormSection.tsx')
    const targetSelect = readSrc('src/app/divination/[type]/forms/TargetPersonSelect.tsx')
    const credits = readSrc('src/app/divination/[type]/forms/CreditsDisplay.tsx')
    const privacy = readSrc('src/app/divination/[type]/forms/PrivacySettings.tsx')
    const coinPanel = readSrc('src/app/divination/[type]/forms/fields/CoinCastPanel.tsx')
    const fengshui = readSrc('src/app/divination/[type]/forms/FengshuiForm.tsx')
    const submit = readSrc('src/app/divination/[type]/forms/SubmitButton.tsx')

    // Outer form owns the single oriental-sanctuary-card frame
    expect(formShell).toContain('oriental-sanctuary-card p-5 sm:p-7')

    // Inner sections are frameless — no nested oriental-sanctuary-card clutter
    expect(formSection).not.toContain('oriental-sanctuary-card')
    expect(targetSelect).not.toContain('oriental-sanctuary-card')
    expect(credits).not.toContain('oriental-sanctuary-card')
    expect(privacy).not.toContain('oriental-sanctuary-card')
    expect(coinPanel).not.toContain('oriental-sanctuary-card')

    // FengShui pairs Direction + Year Built side-by-side on desktop
    expect(fengshui).toContain('grid grid-cols-1 sm:grid-cols-2 gap-4')

    // SubmitButton uses high-contrast dual-theme solid styling (no dark-on-gold muddiness in Light Mode)
    expect(submit).toContain('bg-[#261a0b] text-[#faf8f0] dark:bg-gold dark:text-[#191205]')
  })

  it('unifies non-FAB Xuanji Master icons onto bare Songti 「玄」 without glass orb or spin, and keeps legacy Daoist SVG retired', () => {
    const icons = readSrc('src/components/DivinationIcons.tsx')
    const expanded = readSrc('src/components/master/widget/ExpandedView.tsx')
    const prompt = readSrc('src/components/reading/InContextMasterPrompt.tsx')
    const collapsed = readSrc('src/components/master/widget/CollapsedBar.tsx')
    const homeCard = readSrc('src/components/home/HomeMasterChatCard.tsx')
    const entryCard = readSrc('src/app/divination/MasterEntryCard.tsx')

    // Canonical bare emblem exists and MasterSageIcon delegates to it (no bearded Daoist SVG)
    expect(icons).toContain('export function MasterXuanIcon')
    expect(icons).toContain('xj-master-emblem')
    expect(icons).not.toContain('Daoist Beard')
    expect(icons).not.toContain('master-fab-eclipse')

    // Non-FAB surfaces use bare MasterXuanIcon (or direct xj-master-emblem 「玄機」 in headers) without glass cabochon or spin
    for (const src of [collapsed, entryCard]) {
      expect(src).toContain('<MasterXuanIcon')
      expect(src).not.toContain('master-fab-eclipse')
    }
    for (const src of [expanded, homeCard, prompt]) {
      expect(src).toContain('xj-master-emblem')
      expect(src).not.toContain('master-fab-eclipse')
    }
  })

  it('removes green jade meteors from StarField and wires passive user-interaction meteor resonance', () => {
    const starField = readSrc('src/components/StarField.tsx')
    expect(starField).not.toContain("tint === 'jade'")
    expect(starField).not.toContain('26, 106, 86')
    expect(starField).toContain('computeMeteorCooldownMs')
    expect(starField).toContain("window.addEventListener('pointerdown'")
    expect(starField).toContain("window.addEventListener('keydown'")
  })
})
