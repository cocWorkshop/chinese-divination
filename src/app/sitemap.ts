import type { MetadataRoute } from 'next'
import { prisma } from '@/lib/prisma'
import { SITE_URL } from '@/lib/seo'

const DIVINATION_TYPES = [
  'bazi',
  'ziwei',
  'liuyao',
  'qimen',
  'meihua',
  'fengshui',
  'iching',
] as const

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date()

  const staticPages: MetadataRoute.Sitemap = [
    {
      url: SITE_URL,
      lastModified: now,
      changeFrequency: 'daily',
      priority: 1.0,
    },
    {
      url: `${SITE_URL}/divination`,
      lastModified: now,
      changeFrequency: 'weekly',
      priority: 0.9,
    },
    {
      url: `${SITE_URL}/wiki`,
      lastModified: now,
      changeFrequency: 'weekly',
      priority: 0.8,
    },
    {
      url: `${SITE_URL}/subscribe`,
      lastModified: now,
      changeFrequency: 'monthly',
      priority: 0.7,
    },
    {
      url: `${SITE_URL}/privacy`,
      lastModified: now,
      changeFrequency: 'yearly',
      priority: 0.3,
    },
    {
      url: `${SITE_URL}/terms`,
      lastModified: now,
      changeFrequency: 'yearly',
      priority: 0.3,
    },
  ]

  const landingPages: MetadataRoute.Sitemap = DIVINATION_TYPES.map((type) => ({
    url: `${SITE_URL}/${type}`,
    lastModified: now,
    changeFrequency: 'monthly',
    priority: 0.9,
  }))

  const workspacePages: MetadataRoute.Sitemap = DIVINATION_TYPES.map((type) => ({
    url: `${SITE_URL}/divination/${type}`,
    lastModified: now,
    changeFrequency: 'monthly',
    priority: 0.8,
  }))

  let wikiArticlePages: MetadataRoute.Sitemap = []
  try {
    const articles = await prisma.wikiArticle.findMany({
      where: { published: true },
      select: { slug: true, updatedAt: true },
      orderBy: { updatedAt: 'desc' },
    })
    wikiArticlePages = articles.map((article) => ({
      url: `${SITE_URL}/wiki/${article.slug}`,
      lastModified: article.updatedAt,
      changeFrequency: 'monthly',
      priority: 0.7,
    }))
  } catch {
    // Gracefully fall back to static entries when DB is unavailable during build
  }

  return [...staticPages, ...landingPages, ...workspacePages, ...wikiArticlePages]
}
