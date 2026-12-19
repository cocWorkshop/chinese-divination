import type { Metadata } from 'next'
import { buildPageMetadata } from '@/lib/seo'

export const metadata: Metadata = buildPageMetadata({
  path: '/subscribe',
  title: '機緣商店 · 點數方案與好友分享',
  description:
    '中華占卜機緣方案：全站七派術數與「玄機」對話通用，永久留存無過期限制，亦可邀請好友共得永久機緣。',
  keywords: ['中華占卜', '機緣商店', '八字解盤', '紫微斗數', '玄機'],
})

export default function SubscribeLayout({ children }: { children: React.ReactNode }) {
  return children
}
