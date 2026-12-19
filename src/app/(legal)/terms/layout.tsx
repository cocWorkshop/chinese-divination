import type { Metadata } from 'next'
import { buildPageMetadata } from '@/lib/seo'

export const metadata: Metadata = buildPageMetadata({
  path: '/terms',
  title: '服務條款 · Terms of Service',
  description: '中華占卜服務條款與使用規範：文化研習聲明、帳號責任與機緣點數使用說明。',
})

export default function TermsLayout({ children }: { children: React.ReactNode }) {
  return children
}
