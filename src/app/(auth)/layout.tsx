import type { Metadata } from 'next'
import { buildPageMetadata } from '@/lib/seo'

export const metadata: Metadata = buildPageMetadata({
  path: '/login',
  title: '帳號登入與註冊',
  description: '登入或註冊中華占卜帳號，保存命盤記錄與玄機對話。',
  noIndex: true,
})

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return children
}
