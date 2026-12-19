import { Metadata } from 'next'
import { prisma } from '@/lib/prisma'
import { getPosterConfig } from '@/components/reading/fatePosterConfig'
import { extractCleanReadingExcerpt } from './socialShare'
import { T } from '@/lib/i18n'

/**
 * Server-side metadata generator for public reading cards (/r/[token]).
 * Provides rich OpenGraph and Twitter card previews for Line, WeChat, Discord, Twitter, etc.
 */
export async function generateReadingMetadata(token: string): Promise<Metadata> {
  try {
    const reading = await prisma.reading.findFirst({
      where: { shareToken: token, deletedAt: null },
      select: {
        type: true,
        result: true,
        question: true,
        language: true,
        user: { select: { name: true } },
        familyMember: { select: { name: true, relation: true } },
      },
    })

    if (!reading) {
      return {
        title: '找不到此預測結果 | 中華占卜',
        description: '找不到此推演記錄或分享連結已失效。Reading not found or unavailable.',
      }
    }

    const config = getPosterConfig(reading.type)
    const lang = reading.language || 'zh-TW'

    // Clean markdown / JSON structure for crisp openGraph description
    const summary = extractCleanReadingExcerpt(reading.result, 110).replace(/\.\.\.$/, '')

    const title = T(
      lang,
      `【中華占卜】${config.zh}推演 · ${config.motto}`,
      `【Chinese Divination】${config.en} · ${config.motto}`
    )

    const description = summary
      ? `${summary}... ${T(lang, '古法智慧推演，洞析天時地利。', 'Ancient Chinese Divination Metaphysics.')}`
      : T(
          lang,
          '古法智慧推演，洞析天時地利，指引前程明路。',
          'Ancient Chinese Divination Metaphysics.'
        )

    const canonicalUrl = `https://chinese-divination.com/r/${token}`

    return {
      title,
      description,
      openGraph: {
        title,
        description,
        url: canonicalUrl,
        siteName: '中華占卜 · Chinese Divination',
        locale: T(lang, 'zh_TW', 'en_US'),
        type: 'article',
        images: [
          {
            url: '/og-image.png',
            width: 1200,
            height: 630,
            alt: title,
          },
        ],
      },
      twitter: {
        card: 'summary_large_image',
        title,
        description,
        images: ['/og-image.png'],
      },
    }
  } catch {
    return {
      title: '專屬命理靈籤 | 中華占卜',
      description: '古法智慧推演，洞析天時地利，指引前程明路。',
    }
  }
}
