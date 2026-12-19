import Script from 'next/script'
import type { Metadata } from 'next'
import { Inter, Noto_Serif_TC } from 'next/font/google'
import { Toaster } from 'react-hot-toast'
import { SessionProvider } from 'next-auth/react'
import { LanguageProvider } from '@/components/LanguageContext'
import Navbar from '@/components/Navbar'
import MainContent from '@/components/MainContent'
// ChatWidget removed — chat is now embedded in result pages as "玄機" tab
import { MasterChatProvider } from '@/components/master/MasterChatContext'
import MasterChatWidget from '@/components/master/MasterChatWidget'
import ThemeProvider from '@/components/ThemeProvider'
import MotionProvider from '@/components/MotionProvider'
import ConsentPopup from '@/components/ConsentPopup'
import CookieBanner from '@/components/CookieBanner'
import NotificationPopup from '@/components/NotificationPopup'
import NativeInitializer from '@/components/NativeInitializer'
import InstallPrompt from '@/components/InstallPrompt'
import ScrollToTop from '@/components/ScrollToTop'
import SentryClientInit from '@/components/SentryClientInit'
import StarField from '@/components/StarField'
import './globals.css'

const inter = Inter({ subsets: ['latin'], variable: '--font-inter' })
const notoSerifTC = Noto_Serif_TC({
  subsets: ['latin'],
  weight: ['400', '700'],
  variable: '--font-noto-serif',
})

export const metadata: Metadata = {
  metadataBase: new URL('https://chinese-divination.com'),
  applicationName: '中華占卜',
  authors: [{ name: '中華占卜 · Chinese Divination', url: 'https://chinese-divination.com' }],
  creator: '中華占卜',
  publisher: '中華占卜',
  category: 'lifestyle',
  title: {
    default: '中華占卜 · Chinese Divination | 八字命理・紫微斗數・六爻・奇門・風水・萬年曆',
    template: '%s | 中華占卜',
  },
  description:
    '中華占卜 (chinese-divination.com) — 融合古典易學與現代推演的中華傳統術數與萬年曆平台。提供八字排盤、紫微斗數、易經六爻、奇門遁甲、梅花易數、風水堪輿、每日黃曆擇吉與「玄機」AI 命理諮詢。',
  keywords: [
    '中華占卜',
    'Chinese divination',
    '萬年曆',
    '黃曆',
    '擇吉',
    'Chinese Almanac',
    'Perpetual Calendar',
    'BaZi',
    'Four Pillars of Destiny',
    'I Ching',
    'Zi Wei Dou Shu',
    'Purple Star Astrology',
    'Qi Men Dun Jia',
    'Feng Shui',
    'Liu Yao',
    'Mei Hua Yi Shu',
    'AI divination',
    '八字排盤',
    '八字命理',
    '易經',
    '紫微斗數',
    '奇門遁甲',
    '風水佈局',
    '六爻占卜',
    '梅花易數',
    '玄機',
  ],
  openGraph: {
    type: 'website',
    locale: 'zh_TW',
    alternateLocale: ['en_US', 'zh_CN'],
    url: 'https://chinese-divination.com',
    siteName: '中華占卜 · Chinese Divination',
    title: '中華占卜 · Chinese Divination | 八字・紫微・六爻・奇門・風水・萬年曆',
    description:
      '專業線上中華傳統術數排盤與萬年曆擇吉平台：八字命理、紫微斗數、易經六爻、奇門遁甲、梅花易數、風水堪輿與「玄機」AI 命理諮詢。',
    images: [
      {
        url: '/og-image.png',
        width: 1200,
        height: 630,
        alt: '中華占卜 · Chinese Divination — 古典易學與萬年曆平台',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: '中華占卜 · Chinese Divination | 八字・紫微・六爻・奇門・風水・萬年曆',
    description:
      '中華傳統術數與萬年曆平台：八字、紫微斗數、六爻、奇門遁甲、梅花易數、風水堪輿與「玄機」諮詢。',
    images: ['/og-image.png'],
  },
  alternates: {
    canonical: 'https://chinese-divination.com',
    languages: {
      'zh-TW': 'https://chinese-divination.com',
      'en': 'https://chinese-divination.com',
      'x-default': 'https://chinese-divination.com',
    },
  },
  icons: {
    icon: '/favicon.svg',
    shortcut: '/favicon.svg',
    apple: '/icons/apple-touch-icon.png',
  },
  manifest: '/manifest.json',
  other: {
    'apple-mobile-web-app-capable': 'yes',
    'apple-mobile-web-app-status-bar-style': 'black-translucent',
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="zh-TW" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: `(function(){try{var t=localStorage.getItem('theme')||'dark';document.documentElement.className=t}catch(e){document.documentElement.className='dark'}})()` }} />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              '@context': 'https://schema.org',
              '@graph': [
                {
                  '@type': 'Organization',
                  '@id': 'https://chinese-divination.com/#organization',
                  name: '中華占卜',
                  alternateName: 'Chinese Divination',
                  url: 'https://chinese-divination.com',
                  logo: {
                    '@type': 'ImageObject',
                    url: 'https://chinese-divination.com/icons/icon-512x512.png',
                    width: 512,
                    height: 512,
                  },
                  email: 'admin@chinese-divination.com',
                },
                {
                  '@type': 'WebSite',
                  '@id': 'https://chinese-divination.com/#website',
                  url: 'https://chinese-divination.com',
                  name: '中華占卜',
                  alternateName: 'Chinese Divination',
                  inLanguage: ['zh-TW', 'en'],
                  publisher: { '@id': 'https://chinese-divination.com/#organization' },
                },
                {
                  '@type': 'WebApplication',
                  '@id': 'https://chinese-divination.com/#webapp',
                  name: '中華占卜',
                  alternateName: 'Chinese Divination',
                  url: 'https://chinese-divination.com',
                  description:
                    'Classical Chinese divination and perpetual almanac platform offering BaZi, Zi Wei Dou Shu, I Ching, Liu Yao, Qi Men Dun Jia, Mei Hua Yi Shu, Feng Shui, and XuanJi AI consultation.',
                  applicationCategory: 'LifestyleApplication',
                  operatingSystem: 'Web',
                  inLanguage: ['zh-TW', 'en'],
                  featureList: [
                    '萬年曆與每日黃曆擇吉 (Perpetual Almanac & Auspicious Date Finder)',
                    '八字命理排盤 (BaZi Four Pillars)',
                    '紫微斗數十二宮盤 (Zi Wei Dou Shu)',
                    '六爻銅錢搖卦 (Liu Yao Coin Casting)',
                    '奇門遁甲演局 (Qi Men Dun Jia)',
                    '梅花易數起卦 (Mei Hua Yi Shu)',
                    '風水堪輿佈局 (Feng Shui Analysis)',
                    '玄機 AI 命理諮詢 (XuanJi AI Consultation)',
                  ],
                  provider: { '@id': 'https://chinese-divination.com/#organization' },
                  offers: {
                    '@type': 'Offer',
                    price: '0',
                    priceCurrency: 'USD',
                  },
                },
              ],
            }),
          }}
        />
        {process.env.NEXT_PUBLIC_GA_ID && (
          <>
            <Script src={`https://www.googletagmanager.com/gtag/js?id=${process.env.NEXT_PUBLIC_GA_ID}`} strategy="afterInteractive" />
            <Script id="ga4-init" strategy="afterInteractive">{`
              window.dataLayer = window.dataLayer || [];
              function gtag(){dataLayer.push(arguments);}
              gtag('js', new Date());
              gtag('config', '${process.env.NEXT_PUBLIC_GA_ID}');
            `}</Script>
          </>
        )}
      </head>
      <body className={`${inter.variable} ${notoSerifTC.variable} min-h-screen flex flex-col`}>
        <SessionProvider>
          <LanguageProvider>
            <ThemeProvider>
            <MotionProvider>
            <MasterChatProvider>
            <a href="#main-content" className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[100] focus:px-4 focus:py-2 focus:bg-gold focus:text-navy-950 focus:rounded-lg focus:text-sm focus:font-medium">
              Skip to content
            </a>
            <StarField />
            <Navbar />
            <MainContent>
              {children}
            </MainContent>

            <SentryClientInit />
            <NativeInitializer />
            <NotificationPopup />
            <InstallPrompt />
            <ConsentPopup />
            <CookieBanner />
            <MasterChatWidget />
            <ScrollToTop />
            <Toaster
              position="top-center"
              toastOptions={{
                style: {
                  background: 'var(--bg-elevated)',
                  color: 'var(--text-primary)',
                  border: '1px solid var(--border-gold)',
                },
              }}
            />
            </MasterChatProvider>
            </MotionProvider>
          </ThemeProvider>
          </LanguageProvider>
        </SessionProvider>
      </body>
    </html>
  )
}
