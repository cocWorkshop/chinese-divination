import { describe, it, expect } from 'vitest'
import fs from 'fs'
import path from 'path'
import {
  SITE_URL,
  SITE_NAME_ZH,
  SITE_BRAND,
  buildPageMetadata,
  buildBreadcrumbJsonLd,
  buildDivinationWebAppJsonLd,
} from '../seo'

describe('Global brand unification (中華占卜 + 玄機) and SEO hygiene guards', () => {
  it('builds complete canonical, hreflang (with x-default), OpenGraph, Twitter, and noIndex metadata', () => {
    const publicMeta = buildPageMetadata({
      path: '/bazi',
      title: '八字命理排盤',
      description: '免費八字排盤與四柱精析',
      ogImage: '/og-bazi.png',
    })

    expect(publicMeta.alternates?.canonical).toBe(`${SITE_URL}/bazi`)
    expect(publicMeta.alternates?.languages).toMatchObject({
      'zh-TW': `${SITE_URL}/bazi`,
      en: `${SITE_URL}/bazi`,
      'x-default': `${SITE_URL}/bazi`,
    })
    expect((publicMeta.openGraph as { siteName?: string })?.siteName).toBe(SITE_BRAND)
    expect((publicMeta.twitter as { images?: string[] })?.images).toEqual([`${SITE_URL}/og-bazi.png`])
    expect(publicMeta.robots).toBeUndefined()

    const privateMeta = buildPageMetadata({
      path: '/dashboard',
      title: '占卜歷史',
      description: '個人占卜歷史',
      noIndex: true,
    })
    expect(privateMeta.robots).toMatchObject({ index: false, follow: false })
  })

  it('builds valid BreadcrumbList and WebApplication JSON-LD without unverified AggregateRating', () => {
    const breadcrumb = buildBreadcrumbJsonLd([
      { name: SITE_NAME_ZH, path: '/' },
      { name: '占卜大廳', path: '/divination' },
      { name: '八字命理', path: '/bazi' },
    ])
    expect(breadcrumb['@type']).toBe('BreadcrumbList')
    expect(breadcrumb.itemListElement).toHaveLength(3)
    expect(breadcrumb.itemListElement[0].item).toBe(SITE_URL)
    expect(breadcrumb.itemListElement[2].item).toBe(`${SITE_URL}/bazi`)

    const webApp = buildDivinationWebAppJsonLd({
      name: '中華占卜 · 八字命理',
      path: '/bazi',
      description: '八字排盤',
    })
    expect(webApp['@type']).toBe('WebApplication')
    expect(webApp.provider.name).toBe(SITE_NAME_ZH)
    expect('aggregateRating' in webApp).toBe(false)
  })

  it('enforces 中華占卜 brand and spam-free @graph JSON-LD in root layout, manifest, robots, and sitemap', () => {
    const layoutContent = fs.readFileSync(path.resolve(__dirname, '../../app/layout.tsx'), 'utf-8')
    const manifestContent = fs.readFileSync(path.resolve(__dirname, '../../../public/manifest.json'), 'utf-8')
    const robotsContent = fs.readFileSync(path.resolve(__dirname, '../../../public/robots.txt'), 'utf-8')
    const sitemapContent = fs.readFileSync(path.resolve(__dirname, '../../app/sitemap.ts'), 'utf-8')

    // Root layout metadata & JSON-LD
    expect(layoutContent).toContain("template: '%s | 中華占卜'")
    expect(layoutContent).toContain('萬年曆')
    expect(layoutContent).toContain("'x-default': 'https://chinese-divination.com'")
    expect(layoutContent).toContain("'@type': 'Organization'")
    expect(layoutContent).toContain("'@type': 'WebSite'")
    expect(layoutContent).toContain("'@type': 'WebApplication'")
    expect(layoutContent).not.toContain('aggregateRating')

    // PWA Manifest uses 中華占卜 brand & Obsidian Xuan-Ink theme
    const manifest = JSON.parse(manifestContent)
    expect(manifest.name).toContain('中華占卜')
    expect(manifest.short_name).toBe('中華占卜')
    expect(manifest.background_color).toBe('#0B0C0E')

    // Robots blocks private/auth paths while exposing sitemap
    expect(robotsContent).toContain('Disallow: /reading/')
    expect(robotsContent).toContain('Disallow: /login')
    expect(robotsContent).toContain('Sitemap: https://chinese-divination.com/sitemap.xml')

    // Sitemap includes homepage daily, 7 landing pages, 7 interactive workspaces, and wiki
    expect(sitemapContent).toContain("changeFrequency: 'daily'")
    expect(sitemapContent).toContain('/wiki')
    expect(sitemapContent).toContain('/divination/${type}')
    expect(sitemapContent).toContain('prisma.wikiArticle.findMany')
  })

  it('ensures all 7 SEO landing pages use 中華占卜 brand, dedicated OG images, breadcrumbs, and zero legacy Xuanji siteName', () => {
    const types = ['bazi', 'ziwei', 'iching', 'liuyao', 'meihua', 'qimen', 'fengshui'] as const
    for (const t of types) {
      const filePath = path.resolve(__dirname, `../../app/(divination)/${t}/page.tsx`)
      const content = fs.readFileSync(filePath, 'utf-8')

      expect(content).toContain('buildPageMetadata')
      expect(content).toContain('buildBreadcrumbJsonLd')
      expect(content).toContain(`ogImage: '/og-${t}.png'`)
      expect(content).not.toContain("siteName: '玄機 Xuanji'")
      expect(content).not.toContain("siteName: 'Xuanji")
      expect(content).not.toContain('aggregateRating')
      expect(content).not.toContain('玄機大師')
      expect(content).not.toContain('玄机大师')
    }
  })

  it('eliminates user-facing 請教大師 and 玄機大師 across UI entry points and agent persona', () => {
    const checkFiles = [
      '../../app/divination/MasterEntryCard.tsx',
      '../../app/divination/masterEntryConfig.ts',
      '../../components/reading/InContextMasterPrompt.tsx',
      '../../components/home/HomeMasterChatCard.tsx',
      '../../components/master/widget/chatCopy.ts',
      '../../components/master/widget/masterFeedbackConfig.ts',
      '../../components/master/widget/MemoryGateModal.tsx',
      '../../app/(legal)/privacy/page.tsx',
      '../../app/(legal)/terms/page.tsx',
      '../../app/profile/page.tsx',
      '../../app/subscribe/page.tsx',
      '../../../divination-refs/master.md',
    ]

    for (const rel of checkFiles) {
      const content = fs.readFileSync(path.resolve(__dirname, rel), 'utf-8')
      expect(content, `${rel} should not contain 請教大師`).not.toContain('請教大師')
      expect(content, `${rel} should not contain 玄機大師`).not.toContain('玄機大師')
      expect(content, `${rel} should not contain 玄机大师`).not.toContain('玄机大师')
    }
  })
})
