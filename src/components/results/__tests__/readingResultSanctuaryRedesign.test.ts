import { describe, it, expect } from 'vitest'
import fs from 'fs'
import path from 'path'
import { resolveLuckyColorStyle } from '../luckyColorTheme'
import {
  computeLunarDateStr,
  formatReadingDateTimeMeta,
  formatChangingYaoLabel,
  truncateMetaSnippet,
} from '../readingHeaderMeta'

describe('Unified Modern Oriental Sanctuary Reading Results Guard', () => {
  const readSrc = (rel: string) => fs.readFileSync(path.resolve(process.cwd(), rel), 'utf-8')

  it('uses frameless canvas wrapper on ReadingResultCard while preserving full-page streaming golden ripple & FullPageFlameEffect without animate-ping', () => {
    const content = readSrc('src/components/ReadingResultCard.tsx')
    expect(content).not.toContain('card-quiet relative rounded-2xl')
    expect(content).not.toContain('animate-ping')
    expect(content).toContain('golden-ripple-fullpage')
    expect(content).toContain('<FullPageFlameEffect')
    expect(content).toContain('question={question}')
    expect(content).toContain('result={result}')
    expect(content).not.toContain('玄機大師正在推演')
    expect(content).not.toContain('實時推演中')
    // No hairline divider separating DaYun/DaXian from the Master Xuanji closing prompt
    expect(content).not.toContain('mt-7 pt-6 border-t border-gold/15 space-y-5')
    expect(content).toContain('<div className="mt-7 space-y-5">')
  })

  it('renders frameless content-first PersonInfoHeader matching design spec without leaking account names', () => {
    const content = readSrc('src/components/results/PersonInfoHeader.tsx')
    const viewContent = readSrc('src/components/ReadingResultView.tsx')
    expect(content).not.toContain('oriental-sanctuary-card')
    expect(content).not.toContain('推演時間：')
    expect(content).not.toContain('求問命主：')
    expect(content).not.toContain('metaParts.push(subjectName)')
    expect(content).toContain("targetType === 'family' && familyMember")
    expect(content).toContain('<h1')
    expect(content).toContain('fiveElementsClass')
    expect(content).toContain('destinyGenderPrefix')
    // Lucky Colors (with semantic per-color styling) & Auspicious Directions + unified BaZi/ZiWei lunar date in title header
    expect(content).toContain('parsed?.luckyInfo')
    expect(content).toContain('resolveLuckyColorStyle')
    expect(content).toContain('computeLunarDateStr')
    expect(content).toContain("T(lang, '幸運色', 'Lucky Colors')")
    expect(content).toContain("T(lang, '吉方位', 'Auspicious Directions')")
    // No redundant bottom hairline on frameless header (chart card below supplies visual boundary)
    expect(content).not.toContain('<header className="pb-5 mb-6 border-b border-gold/15">')
    // Desktop reading view uses wider max-w-5xl canvas so full charts fit without horizontal scroll
    expect(viewContent).toContain('max-w-5xl')
  })

  it('resolves Chinese and English lucky colors to matching dual-theme classes and enforces high global text contrast', () => {
    expect(resolveLuckyColorStyle('翠綠').text).toContain('emerald')
    expect(resolveLuckyColorStyle('靛藍').text).toContain('indigo')
    expect(resolveLuckyColorStyle('朱紅').text).toContain('rose')
    expect(resolveLuckyColorStyle('明黃').text).toContain('amber')
    expect(resolveLuckyColorStyle('紫羅蘭').text).toContain('violet')
    expect(resolveLuckyColorStyle('玄黑').text).toContain('slate')
    expect(resolveLuckyColorStyle('Sky Blue').text).toContain('sky')

    // Global dual-theme contrast: Su-Jian Song-Ink (Plan A) light & Obsidian Xuan-Ink dark palette guard
    const css = readSrc('src/app/globals.css')
    expect(css).toContain('--bg-primary: #f3efe6;')
    expect(css).toContain('--bg-surface: #faf8f3;')
    expect(css).toContain('--text-primary: #1c1915;')
    expect(css).toContain('--text-secondary: rgba(28, 25, 21, 0.84);')
    expect(css).toContain('--text-muted: rgba(28, 25, 21, 0.64);')
    expect(css).toContain('--bg-primary: #0b0c0e;')
    expect(css).toContain('--bg-surface: #131418;')
    expect(css).toContain('--text-secondary: rgba(244, 240, 232, 0.86);')
    expect(css).toContain('--text-muted: rgba(230, 226, 216, 0.68);')

    // Concise share drawer without verbose copy or redundant divider
    const poster = readSrc('src/components/reading/FatePosterModal.tsx')
    expect(poster).toContain("title={T(lang, '分享', 'Share')}")
    expect(poster).not.toContain('專屬命理靈籤分享卡')
    expect(poster).not.toContain('點擊展開預覽與社交分享')
    expect(poster).toContain('bordered={false}')

    // Feedback row drops redundant bottom hairline above Share trigger
    const feedback = readSrc('src/components/ReadingFeedback.tsx')
    expect(feedback).not.toContain('py-3.5 border-b border-gold/15')
  })

  it('formats event divination timestamps with traditional Shichen + lunar dates and wires inputData across saved and live reading views', () => {
    expect(computeLunarDateStr('1988-09-17')).toBe('一九八八年八月初七')
    expect(computeLunarDateStr('1988-09-17', 'lunar')).toBe('')

    const chou = formatReadingDateTimeMeta('2026-12-13T01:32', 'zh-TW')
    expect(chou?.solarWithShichen).toBe('2026年12月13日 01:32（丑時）')
    expect(chou?.lunarLabel).toBe('農曆二〇二六年十一月初五')

    const earlyZi = formatReadingDateTimeMeta('2026-12-13T00:51', 'zh-TW')
    expect(earlyZi?.shichen).toBe('早子時')

    const lateZi = formatReadingDateTimeMeta('2026-12-13T23:15', 'zh-TW')
    expect(lateZi?.shichen).toBe('晚子時')

    const weiEn = formatReadingDateTimeMeta('2026-06-07T13:07', 'en')
    expect(weiEn?.solarWithShichen).toBe('2026-06-07 13:07（Wei）')

    expect(formatChangingYaoLabel([4, 6], 'zh-TW')).toBe('四爻、上爻動')
    expect(formatChangingYaoLabel([], 'zh-TW')).toBe('靜卦無動爻')
    expect(formatChangingYaoLabel([1], 'en')).toBe('Changing: Line 1')

    expect(truncateMetaSnippet('  男，農曆1988年8月初七生  ', 32)).toBe('男，農曆1988年8月初七生')
    expect(truncateMetaSnippet('a'.repeat(40), 10)).toBe('aaaaaaaaaa…')

    // inputData flows from both saved reading page and live ReadingPanel through ReadingResultCard into PersonInfoHeader
    expect(readSrc('src/components/ReadingResultCard.tsx')).toContain('inputData={inputData}')
    expect(readSrc('src/app/reading/[id]/page.tsx')).toContain('inputData={reading.inputData ?? null}')
    expect(readSrc('src/app/divination/[type]/components/ReadingPanel.tsx')).toContain('inputData={form as unknown as Record<string, unknown>}')

    const header = readSrc('src/components/results/PersonInfoHeader.tsx')
    expect(header).toContain('formatReadingDateTimeMeta')
    expect(header).toContain('formatChangingYaoLabel')
    expect(header).toContain("strInput('yearBuilt')")
    expect(header).toContain("strInput('ownerInfo')")
    expect(header).toContain("strInput('meihuaMethod')")
  })

  it('defaults SectionDrawer to compact editorial hairline mode for prose and single oriental-sanctuary-card for lg charts', () => {
    const content = readSrc('src/components/results/SectionDrawer.tsx')
    expect(content).toContain("effectiveVariant = variant ?? (isLg ? 'card' : 'editorial')")
    expect(content).toContain('focus-visible:ring-inset focus-visible:ring-gold/70')
    expect(content).not.toContain('border-gold/40 shadow-lg')
  })

  it('preserves Five-Element icons beside BaZi stems/branches, ZiWei SanFang-SiZheng SVG, and removes all scattered in-chart Master buttons', () => {
    const bazi = readSrc('src/components/results/BaziResultV2.tsx')
    const ziwei = readSrc('src/components/results/ZiweiResultV2.tsx')
    const liuyao = readSrc('src/components/results/LiuYaoResult.tsx')
    const qimen = readSrc('src/components/results/QimenResult.tsx')
    const fengshui = readSrc('src/components/results/FengshuiResult.tsx')
    const other = readSrc('src/components/results/OtherResult.tsx')

    // BaZi: FiveElementIcon beside stems/branches + hidden stems element labels + Day Pillar highlight
    expect(bazi).toContain('<FiveElementIcon')
    expect(bazi).toContain('{hs}{hEl}')
    expect(bazi).toContain('bg-gold/[0.06]')

    // ZiWei: Deterministic SanFang-SiZheng SVG constellation + square SiHua seals
    expect(ziwei).toContain('getSanFangSiZheng')
    expect(ziwei).toContain('ZW_CENTER_ANCHORS')
    expect(ziwei).toContain('mutagenSealClass')

    // FengShui: Interactive Flying Star inspector with authentic star names & sitting/facing badges
    expect(fengshui).toContain('NINE_STAR_NAME')
    expect(fengshui).toContain('getPalaceStarTag')

    // MeiHua: 3-stage evolution + FiveElementIcon on Ti/Yong
    expect(other).toContain('<FiveElementIcon')
    expect(other).toContain('benUpperRole')

    // QiMen: Luoshu numeral + Trigram + 4-cell inspector (luckyInfo consolidated in PersonInfoHeader)
    expect(qimen).toContain('LUOSHU_NUMERAL')
    expect(qimen).toContain('PALACE_TRIGRAM')
    expect(qimen).not.toContain('luckyInfo={d.luckyInfo}')
    expect(qimen).not.toContain('<StreamingLuckyInfo')
    expect(qimen).not.toContain('card-mystic-l1')

    // Zero scattered in-chart Master triggers across all renderers (unified in InContextMasterPrompt)
    expect(bazi).not.toContain('useMasterChatActions')
    expect(ziwei).not.toContain('useMasterChatActions')
    expect(liuyao).not.toContain('useMasterChatActions')
    expect(qimen).not.toContain('useMasterChatActions')
  })

  it('enforces dual-theme high-contrast colors (no dark-only invisible light-mode classes) across result renderers', () => {
    const files = [
      'src/components/results/BaziResultV2.tsx',
      'src/components/results/LiuYaoResult.tsx',
      'src/components/results/IChingResult.tsx',
      'src/components/results/QimenResult.tsx',
      'src/components/results/FengshuiResult.tsx',
      'src/components/results/OtherResult.tsx',
    ]
    for (const file of files) {
      const content = readSrc(file)
      expect(content, `${file} should not hardcode bare light-mode invisible text-yellow-300`).not.toMatch(/(?<!dark:)text-yellow-300\b/)
      expect(content, `${file} should not hardcode bare light-mode invisible text-green-300`).not.toMatch(/(?<!dark:)text-green-300\b/)
      expect(content, `${file} should not hardcode bare light-mode invisible text-gray-300`).not.toMatch(/(?<!dark:)text-gray-300\b/)
      expect(content, `${file} should not hardcode bare light-mode invisible text-amber-200`).not.toMatch(/(?<!dark:)text-amber-200\b/)
    }
  })

  it('keeps intuitive 5-star SVG rating in ReadingFeedback without emoji and replaces 常叩 text with icon on /divination', () => {
    const feedback = readSrc('src/components/ReadingFeedback.tsx')
    const prompt = readSrc('src/components/reading/InContextMasterPrompt.tsx')
    const divination = readSrc('src/app/divination/page.tsx')

    expect(feedback).not.toContain('💬')
    expect(feedback).toContain('[1, 2, 3, 4, 5].map')

    expect(prompt).not.toContain('連貫上下文解盤')
    expect(prompt).not.toContain('#{idx + 1}')
    expect(prompt).toContain("T(lang, '玄機大師', 'Master Xuanji')")
    expect(prompt).toContain("T(lang, '展開', 'Expand')")
    expect(prompt).not.toContain('向玄機大師追問')
    expect(prompt).not.toContain('展開對話')

    // Divination BaZi card uses clean icon badge (title/aria-label only, no visible 常叩 text inside span)
    // and pre-populates DEFAULT_SERVICES / DEFAULT_COSTS for instant first paint without waiting on visibility API
    expect(divination).toContain('aria-label={T(lang, \'常叩\', \'Popular\')}')
    expect(divination).toContain('<svg')
    expect(divination).not.toMatch(/>\s*\{T\(lang,\s*'常叩',\s*'Popular'\)\}\s*</)
    expect(divination).toContain('useState(DEFAULT_SERVICES)')
    expect(divination).toContain('useState<Record<string, number>>(DEFAULT_COSTS)')
  })

  it('prevents invalid Tailwind CSS-variable opacity modifiers, places ZiWei formation below chart, uses serif 玄 FAB, and simplifies MysticalLoader', () => {
    const resultFiles = [
      'src/components/ReadingResultCard.tsx',
      'src/components/results/PersonInfoHeader.tsx',
      'src/components/results/SectionDrawer.tsx',
      'src/components/results/EditorialSectionMatrix.tsx',
      'src/components/results/resultTheme.tsx',
      'src/components/results/BaziResult.tsx',
      'src/components/results/BaziResultV2.tsx',
      'src/components/results/ZiweiResultV2.tsx',
      'src/components/results/LiuYaoResult.tsx',
      'src/components/results/IChingResult.tsx',
      'src/components/results/OtherResult.tsx',
      'src/components/results/QimenResult.tsx',
      'src/components/results/FengshuiResult.tsx',
      'src/components/reading/InContextMasterPrompt.tsx',
    ]
    for (const file of resultFiles) {
      const content = readSrc(file)
      // Regression: Tailwind CSS v3 cannot apply /opacity modifiers to arbitrary hex CSS variables (e.g. bg-[var(--text-primary)]/75),
      // which caused LiuYao & IChing non-changing Yao bars to render completely invisible.
      expect(content, `${file} must not use broken CSS-var Tailwind opacity syntax`).not.toMatch(/\[var\(--[^\]]+\)\]\//)
      // Regression: Tailwind CSS v3.3 lacks spacing steps 13, 15, 4.5, etc. (w-13 h-13 caused BaZi Day Master emblem to collapse)
      expect(content, `${file} must not use non-existent Tailwind v3 spacing classes`).not.toMatch(/\b(?:w|h|p|px|py|pt|pb|pl|pr|gap)-(?:13|15|4\.5|5\.5)\b/)
      // Regression: Tailwind CSS v3.3 default opacity scale only supports multiples of 5 (/12 silently drops the utility)
      expect(content, `${file} must not use non-existent Tailwind v3 /12 opacity modifier`).not.toMatch(/\/12\b/)
    }

    // ZiWei: redundant 紫微斗數天地盤 heading removed; 4x4 grid renders before the formation & fiveElementsClass footer
    const ziwei = readSrc('src/components/results/ZiweiResultV2.tsx')
    expect(ziwei).not.toContain('紫微斗數天地盤')
    const gridIdx = ziwei.indexOf('4x4 Traditional Ring Grid')
    const formationFooterIdx = ziwei.indexOf('Formation, Five-Elements Class & Natal SiHua Summary')
    expect(gridIdx).toBeGreaterThan(0)
    expect(formationFooterIdx).toBeGreaterThan(gridIdx)

    // Master FAB uses S2 liquid-crystal eclipse rim with modern Songti (font-serif) 玄; prompt uses serif 玄 emblem
    const fab = readSrc('src/components/master/widget/MasterFab.tsx')
    const prompt = readSrc('src/components/reading/InContextMasterPrompt.tsx')
    const scrollTop = readSrc('src/components/ScrollToTop.tsx')
    expect(fab).toContain('master-fab-eclipse')
    expect(fab).toContain('master-fab-glyph font-serif')
    expect(fab).toContain('玄')
    expect(fab).not.toContain('<MasterSageIcon')
    expect(prompt).toContain('玄')
    expect(prompt).not.toContain('<MasterSageIcon')
    expect(scrollTop).toContain('<svg')
    expect(scrollTop).not.toContain('▲')

    // MysticalLoader omits the over-engineered 3-step ritual stages
    const loader = readSrc('src/components/MysticalLoader.tsx')
    expect(loader).not.toContain('乾坤定序')
    expect(loader).not.toContain('星曜入宮')
    expect(loader).not.toContain('天機凝聚')

    // Plan A (2-Column Editorial Matrix) applied uniformly across all 7 divination result pages
    const matrix = readSrc('src/components/results/EditorialSectionMatrix.tsx')
    expect(matrix).toContain('grid-cols-1 md:grid-cols-2')
    expect(matrix).toContain('md:col-span-2')
    for (const renderer of [
      'src/components/results/BaziResultV2.tsx',
      'src/components/results/ZiweiResultV2.tsx',
      'src/components/results/LiuYaoResult.tsx',
      'src/components/results/IChingResult.tsx',
      'src/components/results/OtherResult.tsx',
      'src/components/results/QimenResult.tsx',
      'src/components/results/FengshuiResult.tsx',
    ]) {
      const src = readSrc(renderer)
      expect(src, `${renderer} should use EditorialSectionMatrix`).toContain('<EditorialSectionMatrix')
      // Unified chart frame across all 7 systems: pure headerless oriental-sanctuary-card with metadata cleanly below the chart
      expect(src, `${renderer} should use unified headerless oriental-sanctuary-card frame`).toContain('<div className="oriental-sanctuary-card p-5 sm:p-6 mb-5">')
      expect(src, `${renderer} should not wrap top chart in SectionDrawer size="lg"`).not.toContain('size="lg"')
    }
    // FengShui 3x3 grid and palace inspector span full width of the chart card (no max-w-2xl shrinkage)
    expect(readSrc('src/components/results/FengshuiResult.tsx')).not.toContain('max-w-2xl mx-auto')
  })
})
