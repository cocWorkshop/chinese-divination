import { describe, it, expect, vi } from 'vitest'
import {
  getMasterEntryConfig,
  getMasterQuickPrompts,
  handleMasterEntryAction,
} from '../masterEntryConfig'

describe('Master Xuanji Entry Configuration and Logic (Issue #147 & Refactor C-3)', () => {
  it('should return correct localized strings for Traditional Chinese', () => {
    const config = getMasterEntryConfig('zh-TW')
    expect(config.title).toBe('玄機')
    expect(config.role).toContain('命理顧問')
    expect(config.description).toBeDefined()
    expect(config.ctaButton).toBe('請教')
  })

  it('should return correct localized strings for English', () => {
    const config = getMasterEntryConfig('en')
    expect(config.title).toBe('XuanJi')
    expect(config.role).toContain('Destiny Consultant')
    expect(config.description).toBeDefined()
    expect(config.ctaButton).toBe('Ask')
  })

  it('should provide 8 localized quick prompt chips with themes (2*4 mobile, 4*2 desktop)', () => {
    const zhPrompts = getMasterQuickPrompts('zh-TW')
    expect(zhPrompts.length).toBe(8)
    expect(zhPrompts[0].prompt).toContain('不知')
    expect(zhPrompts.every((p) => p.theme)).toBe(true)

    const enPrompts = getMasterQuickPrompts('en')
    expect(enPrompts.length).toBe(8)
    expect(enPrompts[0].prompt).toContain('oracle')
    expect(enPrompts.every((p) => p.theme)).toBe(true)
  })

  it('should redirect to login if unauthenticated user clicks entry', () => {
    const mockRouterPush = vi.fn()
    const mockSetShape = vi.fn()
    const mockSendMessage = vi.fn()

    handleMasterEntryAction({
      masterEnabled: false,
      routerPush: mockRouterPush,
      setShape: mockSetShape,
      sendMessage: mockSendMessage,
    })

    expect(mockRouterPush).toHaveBeenCalledWith('/login?callbackUrl=%2Fdivination')
    expect(mockSetShape).not.toHaveBeenCalled()
    expect(mockSendMessage).not.toHaveBeenCalled()
  })

  it('should expand master widget when authenticated user clicks entry without prompt', () => {
    const mockRouterPush = vi.fn()
    const mockSetShape = vi.fn()
    const mockSendMessage = vi.fn()

    handleMasterEntryAction({
      masterEnabled: true,
      routerPush: mockRouterPush,
      setShape: mockSetShape,
      sendMessage: mockSendMessage,
    })

    expect(mockRouterPush).not.toHaveBeenCalled()
    expect(mockSetShape).toHaveBeenCalledWith('expanded')
    expect(mockSendMessage).not.toHaveBeenCalled()
  })

  it('should expand master widget and send message immediately with a fresh session when authenticated user clicks quick prompt chip', async () => {
    const mockRouterPush = vi.fn()
    const mockSetShape = vi.fn()
    const mockSendMessage = vi.fn()
    const mockStartNewSession = vi.fn().mockResolvedValue(undefined)
    const testPrompt = '我想合參八字與紫微'

    await handleMasterEntryAction({
      masterEnabled: true,
      prompt: testPrompt,
      routerPush: mockRouterPush,
      setShape: mockSetShape,
      sendMessage: mockSendMessage,
      startNewSession: mockStartNewSession,
    })

    expect(mockRouterPush).not.toHaveBeenCalled()
    expect(mockStartNewSession).toHaveBeenCalledTimes(1)
    expect(mockSetShape).toHaveBeenCalledWith('expanded')
    expect(mockSendMessage).toHaveBeenCalledWith(testPrompt, { immediate: true })
  })

  it('should safeguard optimistic bubbles against race conditions in MasterChatContext loadHistory', async () => {
    const fs = await import('fs')
    const path = await import('path')
    const contextContent = fs.readFileSync(
      path.resolve(__dirname, '../../../components/master/MasterChatContext.tsx'),
      'utf-8'
    )

    // loadHistory must check pendingSendsRef.current.length === 0 to prevent wiping prompt bubbles
    expect(contextContent).toContain('pendingSendsRef.current.length === 0')
    // sendMessage must support { immediate?: boolean }
    expect(contextContent).toContain('options?: { immediate?: boolean }')
  })

  it('should avoid legacy 玄機驗證 stamp text in MasterEntryCard', async () => {
    const fs = await import('fs')
    const path = await import('path')
    const fileContent = fs.readFileSync(path.resolve(__dirname, '../MasterEntryCard.tsx'), 'utf-8')
    expect(fileContent).toContain('oriental-sanctuary-card')
    expect(fileContent).not.toContain('玄機驗證')
    expect(fileContent).not.toContain('玄机验证')
  })

  it('should eliminate pretentious, hollow slogans and self-made jargon from MasterEntryCard and divination page', async () => {
    const fs = await import('fs')
    const path = await import('path')
    const cardContent = fs.readFileSync(path.resolve(__dirname, '../MasterEntryCard.tsx'), 'utf-8')
    const pageContent = fs.readFileSync(path.resolve(__dirname, '../page.tsx'), 'utf-8')

    // Banned pretentious phrases in MasterEntryCard
    expect(cardContent).not.toContain('天地無全功')
    expect(cardContent).not.toContain('天機玄覽')
    expect(cardContent).not.toContain('歲時氣象')
    expect(cardContent).not.toContain('意圖直達')
    expect(cardContent).not.toContain('登堂請益')
    expect(cardContent).not.toContain('快捷請益')
    expect(cardContent).not.toContain('快捷请益')

    // Banned empty slogans in page header
    expect(pageContent).not.toContain('正統術數 · 叩問天機')
    expect(pageContent).not.toContain('六派源流 · 靜心求索')
    expect(pageContent).not.toContain('六派源流 · 洞察命理契機')

    // Presets are hidden by default and toggled by dropdown arrow under the 請教大師 button
    expect(cardContent).toContain('ChevronDownIcon')
    expect(cardContent).toContain('showPresets')
    expect(cardContent).toContain('grid-cols-2')
    expect(cardContent).toContain('sm:grid-cols-4')

    // Center alignment and full-width buttons inside grid cells
    expect(cardContent).toContain('justify-center')

    // Domain-based subtle themes must be mapped
    expect(cardContent).toContain('PROMPT_THEMES')

    // Must feature the clean command bar input with 請教 (no Master suffix, no arrow)
    expect(cardContent).toContain('<input')
    expect(cardContent).toContain("T(lang, '請教', 'Ask')")
    expect(cardContent).not.toContain('請教大師')
    expect(cardContent).not.toContain('向大師提問')
    // User explicitly requested removing '正統術數', '自選起盤', and any top divider line above oracle cards
    expect(pageContent).not.toContain('正統術數')
    expect(pageContent).not.toContain('自選起盤')
    expect(pageContent).not.toContain('h-px flex-1 bg-gradient-to-r')

    // Vertical centering when viewport height is sufficient (min-h-[calc(100vh-4rem)] + justify-center)
    expect(pageContent).toContain('min-h-[calc(100vh-4rem)]')
    expect(pageContent).toContain('justify-center')
    // MainContent no longer adds pb-20 dead space, so /divination needs no -mb-20 hack
    const mainContent = fs.readFileSync(path.resolve(__dirname, '../../../components/MainContent.tsx'), 'utf-8')
    expect(mainContent).not.toContain('pb-20')
    expect(pageContent).not.toContain('-mb-20')

    // Unified cohesive sanctuary layout: DailyAlmanacCard header + 6 oracle cards + inline MasterEntryCard
    expect(pageContent).toContain('<DailyAlmanacCard')
    expect(pageContent).toContain('variant="header"')
    expect(pageContent).toContain('<MasterEntryCard')
    // Oracle cards: 2 columns on mobile (grid-cols-2) and 3 on desktop (lg:grid-cols-3)
    expect(pageContent).toContain('grid-cols-2 lg:grid-cols-3')

    // MasterChatWidget suppresses bottom-right FAB on /divination page
    const widgetContent = fs.readFileSync(path.resolve(__dirname, '../../../components/master/MasterChatWidget.tsx'), 'utf-8')
    expect(widgetContent).toContain("pathname === '/divination'")
    expect(widgetContent).toContain('isDivinationHub ? null')

    // Footer suppresses rendering on /divination page to avoid forcing scrollbars beneath fixed dock
    const footerContent = fs.readFileSync(path.resolve(__dirname, '../../../components/Footer.tsx'), 'utf-8')
    expect(footerContent).toContain("pathname === '/divination'")

    // globals.css uses overflow-y: auto instead of forcing a persistent scrollbar via overflow-y: scroll
    const cssContent = fs.readFileSync(path.resolve(__dirname, '../../globals.css'), 'utf-8')
    expect(cssContent).toContain('overflow-y: auto;')
    expect(cssContent).not.toContain('overflow-y: scroll;')
  })

  it('should globally map divination icons to DivinationLayout Demo archetypes with authentic BaZi destiny scroll', async () => {
    const fs = await import('fs')
    const path = await import('path')
    const iconsContent = fs.readFileSync(path.resolve(__dirname, '../../../components/DivinationIcons.tsx'), 'utf-8')

    // BaZi uses destiny scroll / chart parchment (📜) instead of Buddhist prayer beads (📿) or raw box fence
    expect(iconsContent).toContain("bazi: { glyph: '📜', label: '八字命理' }")
    expect(iconsContent).not.toContain('📿')

    // Classical archetypes from DivinationLayout Demo
    expect(iconsContent).toContain("liuyao: { glyph: '🪙', label: '六爻占卜' }")
    expect(iconsContent).toContain("iching: { glyph: '☯', label: '易經占卜' }")
    expect(iconsContent).toContain("ziwei: { glyph: '✨', label: '紫微斗數' }")
    expect(iconsContent).toContain("qimen: { glyph: '🧭', label: '奇門遁甲' }")
    expect(iconsContent).toContain("fengshui: { glyph: '🏔️', label: '風水佈局' }")
    expect(iconsContent).toContain("meihua: { glyph: '🌸', label: '梅花易數' }")
    expect(iconsContent).toContain("xiaoliuren: { glyph: '✋', label: '小六壬' }")
    expect(iconsContent).toContain("tarot: { glyph: '🃏', label: '塔羅牌陣' }")

    // Exported components exist
    expect(iconsContent).toContain('export function BaZiIcon')
    expect(iconsContent).toContain('export function LiuYaoIcon')
    expect(iconsContent).toContain('export function IChingIcon')
    expect(iconsContent).toContain('export function ZiWeiIcon')
    expect(iconsContent).toContain('export function QiMenIcon')
    expect(iconsContent).toContain('export function FengShuiIcon')
    expect(iconsContent).toContain('export function DivinationIcon')
  })

  it('should render StarField with ancient Chinese celestial ecliptic motion, harmonic twinkle, and diverse meteors', async () => {
    const fs = await import('fs')
    const path = await import('path')
    const starContent = fs.readFileSync(path.resolve(__dirname, '../../../components/StarField.tsx'), 'utf-8')
    const layoutContent = fs.readFileSync(path.resolve(__dirname, '../../layout.tsx'), 'utf-8')

    // Mounted globally in root layout with fixed full-viewport positioning
    expect(layoutContent).toContain('<StarField />')
    expect(starContent).toContain('fixed inset-0')

    // Serene ecliptic rotation, Big Dipper + 28-Mansion asterisms, harmonic twinkle
    expect(starContent).toContain('CELESTIAL_DRIFT_DEG_PER_SEC')
    expect(starContent).toContain('BIG_DIPPER')
    expect(starContent).toContain('ECLIPTIC_MANSIONS')
    expect(starContent).toContain('Math.sin')

    // Diverse living meteors (micro, classic, twin, bolide)
    expect(starContent).toContain('spawnNaturalMeteor')
    expect(starContent).toContain('evaluateMeteorEnvelope')

    // Respect reduced motion and theme awareness across dark & light modes
    expect(starContent).toContain('prefersReduced')
    expect(starContent).toContain('themeObserver')
    expect(starContent).toContain('visibilitychange')
    expect(starContent).toContain('DARK_PALETTE')
    expect(starContent).toContain('LIGHT_PALETTE')

    // globals.css does not suppress StarField in light mode
    const cssContent = fs.readFileSync(path.resolve(__dirname, '../../globals.css'), 'utf-8')
    expect(cssContent).not.toContain(':root:not(.dark) .xj-stars {\n  display: none !important;\n}')
  })

  it('should expand quick presets inline inside MasterEntryCard when toggled on /divination', async () => {
    const fs = await import('fs')
    const path = await import('path')
    const pageContent = fs.readFileSync(path.resolve(__dirname, '../page.tsx'), 'utf-8')
    const cardContent = fs.readFileSync(path.resolve(__dirname, '../MasterEntryCard.tsx'), 'utf-8')

    // MasterEntryCard accepts controlled presetsExpanded & onTogglePresets
    expect(cardContent).toContain('presetsExpanded?: boolean')
    expect(cardContent).toContain('onTogglePresets?: (expanded: boolean) => void')
    expect(cardContent).toContain('togglePresets')

    // page.tsx manages presetsExpanded state and passes it down
    expect(pageContent).toContain('const [presetsExpanded, setPresetsExpanded] = useState(false)')
    expect(pageContent).toContain('presetsExpanded={presetsExpanded}')
    expect(pageContent).toContain('onTogglePresets={setPresetsExpanded}')
  })
})
