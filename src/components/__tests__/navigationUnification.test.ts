import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

function readSrc(relPath: string): string {
  return readFileSync(resolve(process.cwd(), relPath), 'utf8')
}

describe('Sitewide Navigation & Plan A BackButton Unification Guard', () => {
  it('BackButton defaults to Plan A frameless minimal serif style with leftward hover nudge', () => {
    const src = readSrc('src/components/BackButton.tsx')
    expect(src).toContain("variant = 'minimal'")
    expect(src).toContain('group-hover:-translate-x-0.5')
    expect(src).toContain('text-[var(--text-muted)] hover:text-[var(--gold)]')
  })

  it('Navbar provides active route gold underline, unified serif links, compact EN/繁 toggle, A3 Master pill, and dual-theme Register CTA', () => {
    const src = readSrc('src/components/Navbar.tsx')
    expect(src).toContain('const navLinkCls = (active: boolean)')
    expect(src).toContain('after:bg-gold')
    expect(src).toContain("T(lang, 'EN', '繁')")
    expect(src).not.toContain('bg-gold text-navy-950')
    expect(src).toContain('bg-[#261a0b] text-[#faf8f0] dark:bg-gold dark:text-[#191205]')
    // Plan A3: restrained hairline gold Master pill in Navbar
    expect(src).toContain('useOptionalMasterChatActions')
    expect(src).toContain('<MasterXuanIcon')
    expect(src).toContain("T(lang, '玄機大師', 'Master')")
    expect(src).toContain("document.getElementById('section-master')?.scrollIntoView")
    expect(src).toContain('masterActions?.toggleShape()')
  })

  it('removes bottom-right floating MasterFab and drops ScrollToTop cleanly to natural bottom offset', () => {
    const widget = readSrc('src/components/master/MasterChatWidget.tsx')
    const scrollTop = readSrc('src/components/ScrollToTop.tsx')
    expect(widget).not.toContain('<MasterFab')
    expect(widget).not.toContain("from './widget/MasterFab'")
    expect(scrollTop).toContain("bottom: 'max(1.5rem, env(safe-area-inset-bottom))'")
    expect(scrollTop).not.toContain('+ 64px')
    expect(scrollTop).toContain('isMasterExpanded')
  })

  it('all inner pages use top-left minimal <BackButton> without redundant breadcrumbs or duplicate bottom back buttons', () => {
    const innerPages = [
      'src/app/divination/[type]/DivinationFlow.tsx',
      'src/app/subscribe/page.tsx',
      'src/app/profile/page.tsx',
      'src/app/profile/portrait/page.tsx',
      'src/app/notifications/page.tsx',
      'src/app/wiki/page.tsx',
      'src/app/(legal)/privacy/page.tsx',
      'src/app/(legal)/terms/page.tsx',
    ]

    for (const file of innerPages) {
      const src = readSrc(file)
      expect(src, `${file} must render <BackButton`).toContain('<BackButton')
      expect(src, `${file} must not render redundant Breadcrumb nav`).not.toContain('aria-label="Breadcrumb"')
      expect(src, `${file} must not render duplicate top-bar 前往占卜大廳 button`).not.toContain("T(lang, '前往占卜大廳'")
      expect(src, `${file} must not render duplicate 返回首頁 footer button`).not.toContain('返回首頁')
      expect(src, `${file} must not hardcode variant="pill" on top BackButton`).not.toContain('variant="pill"')
    }
  })
})
