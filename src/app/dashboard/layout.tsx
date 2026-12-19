import type { Metadata } from 'next'
import { buildPageMetadata } from '@/lib/seo'

export const metadata: Metadata = buildPageMetadata({
  path: '/dashboard',
  title: '占卜歷史記錄',
  description: '查看並管理您的個人占卜與排盤歷史記錄。',
  noIndex: true,
})

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return children
}
