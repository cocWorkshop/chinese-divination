import type { Metadata } from 'next'
import { buildPageMetadata } from '@/lib/seo'

export const metadata: Metadata = buildPageMetadata({
  path: '/privacy',
  title: '隱私政策 · Privacy Policy',
  description: '中華占卜隱私政策：說明生辰資料、占卜記錄與玄機對話記憶的保護措施及用戶控制權。',
})

export default function PrivacyLayout({ children }: { children: React.ReactNode }) {
  return children
}
