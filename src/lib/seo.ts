import type { Metadata } from 'next'

export const SITE_URL = 'https://chinese-divination.com'
export const SITE_NAME_ZH = '中華占卜'
export const SITE_NAME_EN = 'Chinese Divination'
export const SITE_BRAND = `${SITE_NAME_ZH} · ${SITE_NAME_EN}`
export const AGENT_NAME_ZH = '玄機'
export const AGENT_NAME_EN = 'XuanJi'

export interface PageSeoInput {
  /** Path starting with `/` (e.g. `/bazi` or `/divination`). */
  path: string
  title: string
  description: string
  keywords?: string[]
  ogImage?: string
  ogImageAlt?: string
  noIndex?: boolean
}

/**
 * Builds consistent, search-engine-ready Next.js Metadata for public or private routes,
 * guaranteeing canonical URLs, hreflang alternates (`zh-TW`, `en`, `x-default`),
 * OpenGraph, and Twitter cards aligned to the 中華占卜 (Chinese Divination) brand.
 */
export function buildPageMetadata({
  path,
  title,
  description,
  keywords,
  ogImage = '/og-image.png',
  ogImageAlt,
  noIndex = false,
}: PageSeoInput): Metadata {
  const normalizedPath = path === '/' ? '' : path.startsWith('/') ? path : `/${path}`
  const canonicalUrl = `${SITE_URL}${normalizedPath}`
  const imageUrl = ogImage.startsWith('http') ? ogImage : `${SITE_URL}${ogImage}`
  const imageAlt = ogImageAlt ?? `${title} | ${SITE_NAME_ZH}`

  return {
    title,
    description,
    ...(keywords ? { keywords } : {}),
    alternates: {
      canonical: canonicalUrl,
      languages: {
        'zh-TW': canonicalUrl,
        en: canonicalUrl,
        'x-default': canonicalUrl,
      },
    },
    openGraph: {
      type: 'website',
      locale: 'zh_TW',
      alternateLocale: ['en_US', 'zh_CN'],
      url: canonicalUrl,
      siteName: SITE_BRAND,
      title,
      description,
      images: [
        {
          url: imageUrl,
          width: 1200,
          height: 630,
          alt: imageAlt,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: [imageUrl],
    },
    ...(noIndex
      ? {
          robots: {
            index: false,
            follow: false,
            googleBot: {
              index: false,
              follow: false,
            },
          },
        }
      : {}),
  }
}

export interface BreadcrumbItem {
  name: string
  path: string
}

export function buildBreadcrumbJsonLd(items: BreadcrumbItem[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, idx) => ({
      '@type': 'ListItem',
      position: idx + 1,
      name: item.name,
      item: item.path === '/' ? SITE_URL : `${SITE_URL}${item.path}`,
    })),
  }
}

export function buildDivinationWebAppJsonLd(params: {
  name: string
  path: string
  description: string
}) {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    name: params.name,
    url: `${SITE_URL}${params.path}`,
    applicationCategory: 'LifestyleApplication',
    operatingSystem: 'Web',
    inLanguage: ['zh-TW', 'en'],
    description: params.description,
    provider: {
      '@type': 'Organization',
      name: SITE_NAME_ZH,
      alternateName: SITE_NAME_EN,
      url: SITE_URL,
    },
    offers: {
      '@type': 'Offer',
      price: '0',
      priceCurrency: 'USD',
    },
  }
}
