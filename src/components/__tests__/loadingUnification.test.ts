import { describe, it, expect } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'

function readSrc(relPath: string): string {
  return fs.readFileSync(path.resolve(process.cwd(), relPath), 'utf8')
}

describe('Sitewide Loading States Unification & Aesthetic Guard', () => {
  it('defaults MysticalLoader to lightweight page variant and restricts ritual timers to divination mode', () => {
    const src = readSrc('src/components/MysticalLoader.tsx')
    expect(src).toContain("variant = 'page'")
    expect(src).not.toContain("variant = 'divination'")
    // Quote & tip intervals must NOT run for lightweight page/chat loaders
    expect(src).toContain("if (variant !== 'divination') return")
    // Divination ritual stage must fill via flex-1 (never hardcoded min-h-[calc(100vh-...)]) so Footer stays visible on desktop
    expect(src).not.toContain('min-h-[calc(100vh')
    expect(src).toContain('flex-1 flex flex-col items-center justify-between')

    const flow = readSrc('src/app/divination/[type]/DivinationFlow.tsx')
    expect(flow).toContain("showGenerating ? 'flex-1 flex flex-col w-full'")
  })

  it('unifies route-level loading into a single restrained src/app/loading.tsx without blur orbs or redundant sub-route loaders', () => {
    const globalLoading = readSrc('src/app/loading.tsx')
    expect(globalLoading).toContain('<YinYangIcon')
    expect(globalLoading).not.toContain('blur-2xl')
    expect(globalLoading).not.toContain('天機推衍中')
    expect(globalLoading).not.toContain('☯')

    expect(fs.existsSync(path.resolve(process.cwd(), 'src/app/divination/loading.tsx'))).toBe(false)
    expect(fs.existsSync(path.resolve(process.cwd(), 'src/app/profile/loading.tsx'))).toBe(false)
  })

  it('keeps ChartSkeleton free of animate-ping, blur-3xl orbs, hardcoded Chinese text, and BaZi-only pillar labels on non-BaZi charts', () => {
    const skeleton = readSrc('src/components/reading/ChartSkeleton.tsx')
    expect(skeleton).not.toContain('animate-ping')
    expect(skeleton).not.toContain('blur-3xl')
    expect(skeleton).not.toContain('天地氣數凝聚')
    expect(skeleton).not.toContain('時柱')
    expect(skeleton).toContain("const isPillarChart = type === 'bazi'")
  })

  it('standardizes non-divination pages and Suspense fallbacks onto MysticalLoader variant="page" with visitor-aware i18n', () => {
    const standardizedFiles = [
      'src/app/subscribe/page.tsx',
      'src/app/wiki/page.tsx',
      'src/app/wiki/[slug]/page.tsx',
      'src/app/claim/[token]/page.tsx',
      'src/app/delete-account/[token]/page.tsx',
      'src/app/verify-email/page.tsx',
      'src/app/share/[code]/page.tsx',
      'src/app/gift/[code]/page.tsx',
      'src/app/profile/_tabs/GrowthTab.tsx',
      'src/app/(auth)/login/page.tsx',
      'src/app/(auth)/register/page.tsx',
      'src/app/(auth)/reset-password/page.tsx',
      'src/app/start/page.tsx',
      'src/app/admin/layout.tsx',
      'src/app/admin/page.tsx',
    ]

    for (const file of standardizedFiles) {
      const src = readSrc(file)
      expect(src, `${file} must use MysticalLoader`).toContain('<MysticalLoader')
      expect(src, `${file} must explicitly use variant="page"`).toContain('variant="page"')
    }

    const publicReading = readSrc('src/app/r/[token]/PublicReadingClient.tsx')
    expect(publicReading).toContain('<MysticalLoader lang={visitorLang} variant="page"')
    expect(publicReading).not.toContain('<MysticalLoader lang="zh-TW"')
  })
})
