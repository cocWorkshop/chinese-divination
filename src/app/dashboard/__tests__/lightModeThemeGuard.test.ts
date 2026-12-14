import { describe, it, expect } from 'vitest'
import fs from 'fs'
import path from 'path'

describe('Dashboard & Growth System Dual-Theme (Light / Dark Mode) Integrity Guard', () => {
  const dashboardPath = path.resolve(__dirname, '../page.tsx')
  const growthTabPath = path.resolve(__dirname, '../../profile/_tabs/GrowthTab.tsx')
  const profilePagePath = path.resolve(__dirname, '../../profile/page.tsx')

  it('never hardcodes dark-navy gradients or muddy dark-on-gold inline #000 styles on the Dashboard', () => {
    const content = fs.readFileSync(dashboardPath, 'utf-8')

    // Regression: rgba(10,17,40,0.6) painted an ugly dark slate smear across the Growth Ribbon in Light Mode
    expect(content).not.toContain('rgba(10,17,40')
    expect(content).not.toContain('rgba(10, 17, 40')

    // Regression: `background: 'var(--gold)', color: '#000'` produced muddy dark-ochre-on-black pills in Light Mode
    expect(content).not.toContain("color: '#000'")
    expect(content).not.toContain("background: !activeTypeFilter ? 'var(--gold)'")
    expect(content).not.toContain("background: active ? 'var(--gold)'")
    expect(content).not.toContain("backgroundColor: 'var(--gold)'")
  })

  it('uses frameless header without double divider, underline filter tabs with search, framed DivinationIcon rows, valid Tailwind /15 hairlines, and unified dual-theme CTA', () => {
    const content = fs.readFileSync(dashboardPath, 'utf-8')

    // Unified sanctuary ledger container (Direction 1) without left accent bar clutter or broken /12 Tailwind opacity
    expect(content).toContain('<div className="oriental-sanctuary-card overflow-hidden">')
    expect(content).not.toContain('border-l-2 border-l-gold/40')
    expect(content).not.toMatch(/\/12\b/)
    expect(content).toContain('border-t border-gold/15')
    // Primary CTA (+ 新占卜) uses unified dual-theme solid surface + PlusIcon
    expect(content).toContain('<PlusIcon size={13} />')
    expect(content).toContain('bg-[#261a0b] text-[#faf8f0] dark:bg-gold dark:text-[#191205]')
    // Minimal underline filter tabs without redundant search box clutter
    expect(content).toContain('border-gold text-gold font-semibold')
    expect(content).not.toContain('type="search"')
    // Framed unified DivinationIcon slot
    expect(content).toContain('w-9 h-9 rounded-xl bg-gold/5 border border-gold/15')
    // Content-first row hierarchy: headline prioritizes question / subject over repeated category labels
    expect(content).toContain('const headline = r.question || subject || fallbackPreview || typeLabel')
  })

  it('keeps GrowthTab hero seal and Profile tabs free of hardcoded dark backgrounds or heavy gradient pills in Light Mode', () => {
    const content = fs.readFileSync(growthTabPath, 'utf-8')
    const profileContent = fs.readFileSync(profilePagePath, 'utf-8')

    expect(content).not.toContain('rgba(10,17,40')
    expect(content).not.toContain('rgba(0,0,0,0.6)')
    expect(content).toContain('border-gold/35 bg-gold/10')

    // Profile tab bar uses minimalist hairline underline (no muddy bg-gold text-navy-950 or heavy yellow gradient pill)
    expect(profileContent).not.toContain('bg-gold text-navy-950')
    expect(profileContent).not.toContain('from-[#e5bf69]')
    expect(profileContent).toContain('after:bg-gold')
  })
})
