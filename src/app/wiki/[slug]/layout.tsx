import type { Metadata } from 'next'
import { prisma } from '@/lib/prisma'
import { buildPageMetadata } from '@/lib/seo'

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>
}): Promise<Metadata> {
  const { slug } = await params
  try {
    const article = await prisma.wikiArticle.findFirst({
      where: { slug, published: true },
      select: { title: true, summary: true, coverImage: true },
    })
    if (article) {
      return buildPageMetadata({
        path: `/wiki/${slug}`,
        title: `${article.title} · 易學知識庫`,
        description:
          article.summary?.trim() ||
          `閱讀《${article.title}》— 中華占卜易學知識庫典籍與術數研習文章。`,
        ogImage: article.coverImage || '/og-image.png',
      })
    }
  } catch {
    // Graceful fallback if DB is unreachable
  }

  return buildPageMetadata({
    path: `/wiki/${slug}`,
    title: '易學知識庫文章',
    description: '中華占卜易學知識庫古典術數研習文章。',
  })
}

export default function WikiArticleLayout({ children }: { children: React.ReactNode }) {
  return children
}
