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
    // Plan B3-A: Dual-line brand lockup (中華占卜 / chinese-divination.com) + hairline divider + sculpted 玄機 pill
    expect(src).toContain("T(lang, '中華占卜', 'Chinese Divination')")
    expect(src).toContain('chinese-divination.com')
    expect(src).toContain('useOptionalMasterChatActions')
    expect(src).toContain('xj-master-emblem')
    expect(src).not.toContain('<MasterXuanIcon')
    expect(src).toContain("T(lang, '玄機', 'XuanJi')")
    expect(src).toContain("document.getElementById('section-master')?.scrollIntoView")
    expect(src).toContain('masterActions?.toggleShape()')
    // Brand lockup places 玄機 directly after 中華占卜 (before the right-side nav links)
    expect(src.indexOf('chinese-divination.com')).toBeLessThan(src.indexOf("T(lang, '玄機', 'XuanJi')"))
    expect(src.indexOf("T(lang, '玄機', 'XuanJi')")).toBeLessThan(src.indexOf('{/* Desktop nav */}'))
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

  it('keeps Footer visible within a single viewport on short forms and pages (no artificial min-h-screen or pb-20 overflow)', () => {
    const main = readSrc('src/components/MainContent.tsx')
    const flow = readSrc('src/app/divination/[type]/DivinationFlow.tsx')
    expect(main).not.toContain('pb-20')
    expect(flow).toContain('flex-1 flex flex-col')
    expect(flow).not.toContain('min-h-[calc(100vh-4rem)]')
    expect(flow).not.toContain('min-h-screen')

    const pagesWithoutFullScreenPush = [
      'src/app/wiki/page.tsx',
      'src/app/claim/[token]/page.tsx',
      'src/app/gift/[code]/page.tsx',
      'src/app/(divination)/bazi/page.tsx',
      'src/app/(divination)/ziwei/page.tsx',
      'src/app/(divination)/liuyao/page.tsx',
      'src/app/(divination)/iching/page.tsx',
      'src/app/(divination)/qimen/page.tsx',
      'src/app/(divination)/meihua/page.tsx',
      'src/app/(divination)/fengshui/page.tsx',
    ]
    for (const file of pagesWithoutFullScreenPush) {
      expect(readSrc(file), `${file} must not use min-h-screen that shoves Footer below viewport`).not.toContain('min-h-screen')
    }
  })

  it('all inner pages use top-left minimal <BackButton> without redundant breadcrumbs or duplicate bottom back buttons', () => {
    const innerPages = [
      'src/app/divination/[type]/DivinationFlow.tsx',
      'src/app/subscribe/page.tsx',
      'src/app/profile/page.tsx',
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

  it('consolidates Master Memory settings into /profile?tab=account and enforces minimalist sanctuary styling across all settings views', () => {
    const portraitRedirect = readSrc('src/app/profile/portrait/page.tsx')
    const profilePage = readSrc('src/app/profile/page.tsx')
    const expandedView = readSrc('src/components/master/widget/ExpandedView.tsx')
    const familyTab = readSrc('src/app/profile/_tabs/FamilyTab.tsx')
    const familyDrawer = readSrc('src/app/profile/_components/FamilyDrawer.tsx')
    const growthTab = readSrc('src/app/profile/_tabs/GrowthTab.tsx')
    const notifications = readSrc('src/app/notifications/page.tsx')

    // /profile/portrait cleanly redirects to /profile?tab=account
    expect(portraitRedirect).toContain("router.replace('/profile?tab=account')")
    expect(portraitRedirect).not.toContain('大師記憶管治')

    // /profile Account tab hosts Master Memory toggle + delete directly (no jump to /profile/portrait)
    expect(profilePage).toContain('/api/profile/portrait/enabled')
    expect(profilePage).toContain('role="switch"')
    expect(profilePage).toContain('xuanji:portraitEnabledChanged')
    expect(profilePage).not.toContain('href="/profile/portrait"')

    // ExpandedView uses Plan 1 lightweight memory popover with inline DELETE /api/profile/portrait (no page jump to /profile/portrait)
    expect(expandedView).toContain('memory-popover-card')
    expect(expandedView).toContain("fetch('/api/profile/portrait', { method: 'DELETE' })")
    expect(expandedView).not.toContain("router.push('/profile/portrait')")
    expect(expandedView).not.toContain('href="/profile/portrait"')

    // Zero legacy emojis or broken light-mode bg-gold text-navy-950 across all settings files
    for (const [name, src] of [
      ['profile/page.tsx', profilePage],
      ['FamilyTab.tsx', familyTab],
      ['FamilyDrawer.tsx', familyDrawer],
      ['GrowthTab.tsx', growthTab],
      ['notifications/page.tsx', notifications],
    ] as const) {
      expect(src, `${name} must not use bg-gold text-navy-950`).not.toContain('bg-gold text-navy-950')
      expect(src, `${name} must not contain legacy emojis`).not.toMatch(/👑|💳|💬|🙏|✏️|👨‍👩‍👧‍👦|📅|🔍|👥|👩|👨|👤/)
    }

    // Notifications uses single unified divide-y card without harsh colored pill backgrounds
    expect(notifications).toContain('oriental-sanctuary-card divide-y divide-gold/15')
    expect(notifications).not.toContain('rgba(59, 130, 246, 0.2)')
  })
})
