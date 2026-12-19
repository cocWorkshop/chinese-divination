import type { Metadata } from 'next'
import { buildPageMetadata } from '@/lib/seo'

export const metadata: Metadata = buildPageMetadata({
  path: '/profile',
  title: '個人資料與設定',
  description: '管理個人生辰檔案、玄機記憶偏好與帳號安全設定。',
  noIndex: true,
})

export default function ProfileLayout({ children }: { children: React.ReactNode }) {
  return children
}
