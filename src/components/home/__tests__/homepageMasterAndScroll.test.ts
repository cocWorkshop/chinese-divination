import { describe, it, expect } from 'vitest'
import fs from 'fs'
import path from 'path'

describe('Homepage 3-page scroll layout & clean Master dialog guards', () => {
  const pageContent = fs.readFileSync(
    path.resolve(__dirname, '../../../app/page.tsx'),
    'utf-8',
  )
  const cardContent = fs.readFileSync(
    path.resolve(__dirname, '../HomeMasterChatCard.tsx'),
    'utf-8',
  )
  const scrollContent = fs.readFileSync(
    path.resolve(__dirname, '../ScrollSection.tsx'),
    'utf-8',
  )
  const footerContent = fs.readFileSync(
    path.resolve(__dirname, '../../Footer.tsx'),
    'utf-8',
  )
  const scrollToTopContent = fs.readFileSync(
    path.resolve(__dirname, '../../ScrollToTop.tsx'),
    'utf-8',
  )
  const globalsContent = fs.readFileSync(
    path.resolve(__dirname, '../../../app/globals.css'),
    'utf-8',
  )
  const personalRouteContent = fs.readFileSync(
    path.resolve(__dirname, '../../../app/api/almanac/personal/route.ts'),
    'utf-8',
  )
  const almanacCardContent = fs.readFileSync(
    path.resolve(__dirname, '../../almanac/DailyAlmanacCard.tsx'),
    'utf-8',
  )
  const divinationPageContent = fs.readFileSync(
    path.resolve(__dirname, '../../../app/divination/page.tsx'),
    'utf-8',
  )
  const guestRouteContent = fs.readFileSync(
    path.resolve(__dirname, '../../../app/api/master/guest/route.ts'),
    'utf-8',
  )

  it('uses a clean 3-page layout (Hero+Almanac, 6 Cards, Master Dialog) with zero extra section copy or Nine Realms', () => {
    expect(pageContent).toContain('id="section-hero"')
    expect(pageContent).toContain('id="section-arts"')
    expect(pageContent).toContain('id="section-master"')
    expect(pageContent).not.toContain('id="section-almanac"')
    expect(pageContent).not.toContain('id="section-realms"')

    // Banned marketing / redundant copy
    expect(pageContent).not.toContain('古法智慧 · 當代精算')
    expect(pageContent).not.toContain('氣數指數')
    expect(pageContent).not.toContain('luckScore')
    expect(pageContent).not.toContain('下滑觀天時')
    expect(pageContent).not.toContain('六大古法術數')
    expect(pageContent).not.toContain('玄機九層')
    expect(pageContent).not.toContain('玄機茶室')
    expect(pageContent).not.toContain('今日天時')
    expect(pageContent).not.toContain('stamp-vermillion')
    expect(pageContent).not.toContain('玄機天算')
    expect(pageContent).not.toContain('深度陪伴')
    expect(pageContent).not.toContain('Deep Companionship')
    expect(pageContent).not.toContain('道友')

    // Hexagram CTA sits inside the center column (before Right column Yi & Ji)
    expect(pageContent).toContain('<DailyAlmanacCard')
    expect(almanacCardContent).toContain("T(lang, '易經起卦 →', 'I Ching Oracle →')")
    expect(almanacCardContent).not.toContain('叩求今日專屬卦辭')
    expect(almanacCardContent.indexOf('易經起卦')).toBeLessThan(almanacCardContent.indexOf('今日所宜'))
    // Minimal downward arrow cue present on Page 1 & Page 2, NOT on Page 3
    expect(pageContent).toContain('<ScrollDownCue')
    expect(pageContent).toContain('targetId="section-arts"')
    expect(pageContent).toContain('nextSectionId="section-master"')
    expect(pageContent).toContain('<ScrollSection id="section-master" maxWidthClass="max-w-4xl" footer={<Footer inline />}>')
    expect(footerContent).toContain("pathname === '/'")

    expect(pageContent).toContain('<HeroParallax>')
    expect(pageContent).toContain('<ScrollSection')
    expect(pageContent).toContain('<SectionNavRail')
    expect(pageContent).toContain('<HomeMasterChatCard')
    expect(pageContent).toContain('useMagneticPageSnap')
    // Cultural disclaimer consolidated & simplified in global Footer (no duplicate block in homepage)
    expect(pageContent).not.toContain('本網站內容融合傳統易學源流與現代數理演算法')
    expect(footerContent).toContain('內容僅供文化研習與個人參考，不構成醫療、法律或財務建議。')
    expect(footerContent).not.toContain('本網站內容融合傳統易學源流與現代數理演算法')
    // ScrollToTop button hidden on homepage to keep the 3-page layout minimal
    expect(scrollToTopContent).toContain("pathname === '/'")
    expect(scrollToTopContent).toContain('if (isHomePage) return null')
  })

  it('renders SectionNavRail as minimal dots only, removes floating divider hairlines, and provides magnetic snap centering', () => {
    expect(scrollContent).toContain('useScroll')
    expect(scrollContent).toContain('useTransform')
    expect(scrollContent).toContain('useSpring')
    expect(scrollContent).toContain('useReducedMotion')
    expect(scrollContent).toContain('useMagneticPageSnap')
    expect(scrollContent).toContain('magneticScrollToSection')
    expect(scrollContent).toContain('getCenteredSectionScrollTop')
    expect(scrollContent).toContain('canAncestorScroll')
    expect(scrollContent).toContain('min-h-[calc(100vh-4rem)]')
    expect(scrollContent).toContain('ariaLabel: string')
    expect(scrollContent).not.toContain('eyebrow')
    expect(scrollContent).not.toContain('numeral')
    expect(scrollContent).not.toContain('lineScaleX')
  })

  it('mirrors the real Master chat UI without fluff copy, uses 朋友 greeting, random everyday prompts, and zero client storage', () => {
    expect(cardContent).toContain("T(lang, '玄機大師', 'Master Xuanji')")
    expect(cardContent).toContain('朋友你好')
    expect(cardContent).toContain('pickRandomStarterQuestions(3)')
    expect(cardContent).toContain('GUEST_MAX_TURNS')
    expect(cardContent).toContain('href="/register"')
    expect(cardContent).toContain('href="/login"')
    expect(cardContent).toContain("T(lang, '請問大師...', 'Ask the Master...')")

    // No verbose/esoteric fluff or legacy wording
    expect(cardContent).not.toContain('stamp-vermillion')
    expect(cardContent).not.toContain('深度陪伴')
    expect(cardContent).not.toContain('道友')
    expect(cardContent).not.toContain('臨時茶室')
    expect(cardContent).not.toContain('免費體驗')
    expect(cardContent).not.toContain('剩餘')
    expect(cardContent).not.toContain('不保存')
    expect(cardContent).not.toContain('也可以點選')

    // Zero client persistence & strict client bundle boundary
    expect(cardContent).not.toContain('localStorage')
    expect(cardContent).not.toContain('sessionStorage')
    expect(cardContent).toContain('@/lib/master/guestChatConfig')
    expect(cardContent).not.toContain("from '@/lib/master/guestChat'")
  })

  it('guarantees POST /api/master/guest has zero DB / portrait / history persistence and uses unified LLM + rate limiting', () => {
    expect(guestRouteContent).not.toContain('prisma')
    expect(guestRouteContent).not.toContain('appendMasterChatMessage')
    expect(guestRouteContent).not.toContain('extractPortrait')
    expect(guestRouteContent).not.toContain('userPortrait')
    expect(guestRouteContent).toContain('streamLLM')
    expect(guestRouteContent).toContain('rateLimit')
    expect(guestRouteContent).toContain('BubbleStreamer')
  })

  it('unifies homepage card surfaces, borders, radii, and shadows under oriental-sanctuary-card without shadow-2xl clashes', () => {
    expect(globalsContent).toContain('.oriental-sanctuary-card {')
    expect(globalsContent).toContain('border: 1px solid var(--card-border);')
    expect(globalsContent).toContain('border-radius: 1rem;')
    expect(globalsContent).toContain('.oriental-sanctuary-card-interactive:hover')

    expect(pageContent).toContain('oriental-sanctuary-card')
    expect(pageContent).toContain('oriental-sanctuary-card-interactive')
    expect(pageContent).not.toContain('shadow-2xl')

    expect(cardContent).toContain('oriental-sanctuary-card')
    expect(cardContent).not.toContain('shadow-2xl')
  })

  it('switches the almanac right column to personal Ziping daily flow for authenticated users via a read-only route and shares DailyAlmanacCard on /divination', () => {
    expect(almanacCardContent).toContain('/api/almanac/personal')
    expect(almanacCardContent).toContain("T(lang, '我的流日', 'My Daily Flow')")
    expect(almanacCardContent).toContain('我的流日 · ${personalAlmanac.tenGod}（${personalAlmanac.moodLabelZh}）')
    expect(almanacCardContent).not.toContain('你的流日')
    expect(almanacCardContent).toContain('${personalAlmanac.tenGod}（${personalAlmanac.moodLabelZh}）')
    expect(almanacCardContent).toContain('補充生辰看個人流日')
    expect(almanacCardContent).not.toContain('shadow-2xl')
    // Option A: mutually exclusive ternary prevents showing both public Yi/Ji and personal Xi/Ji simultaneously
    expect(almanacCardContent).toContain('{personalAlmanac ? (')

    // Authenticated /divination hub renders the exact same DailyAlmanacCard at the top above the oracle grid
    expect(divinationPageContent).toContain('<DailyAlmanacCard')
    expect(divinationPageContent.indexOf('<DailyAlmanacCard')).toBeLessThan(
      divinationPageContent.indexOf('visibleServices.map'),
    )

    // Route is authenticated and strictly read-only
    expect(personalRouteContent).toContain('await auth()')
    expect(personalRouteContent).toContain('status: 401')
    expect(personalRouteContent).toContain('calculatePersonalDailyAlmanac')
    expect(personalRouteContent).not.toContain('.update(')
    expect(personalRouteContent).not.toContain('.create(')
  })

  it('hides the bottom-right Master FAB on homepage and embeds the full authenticated ExpandedView inline as Page 3', () => {
    const widgetContent = fs.readFileSync(
      path.resolve(__dirname, '../../master/MasterChatWidget.tsx'),
      'utf-8',
    )
    const expandedContent = fs.readFileSync(
      path.resolve(__dirname, '../../master/widget/ExpandedView.tsx'),
      'utf-8',
    )

    // MasterChatWidget hides FAB & overlay on '/'
    expect(widgetContent).toContain("const isHomePage = pathname === '/'")
    expect(widgetContent).toContain('if (!enabled || isAuthPage || isHomePage) return null')

    // HomeMasterChatCard embeds full ExpandedView inline for authenticated users
    expect(cardContent).toContain('useMasterChat')
    expect(cardContent).toContain('if (isAuthenticated && masterChat.enabled)')
    expect(cardContent).toContain('mode="inline"')

    // ExpandedView inline mode uses viewport-safe oriental-sanctuary-card height so Page 3 + Footer fit in 1 viewport
    expect(expandedContent).toContain("mode?: 'overlay' | 'inline'")
    expect(expandedContent).toContain("const isInline = mode === 'inline'")
    expect(expandedContent).toContain('if (isInline) return')
    expect(expandedContent).toContain('{!isInline && (')
    expect(expandedContent).toContain('oriental-sanctuary-card relative w-full h-[min(520px,calc(100vh-14rem))] sm:h-[min(600px,calc(100vh-13rem))]')
  })
})
