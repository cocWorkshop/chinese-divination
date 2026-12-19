import type { Metadata } from 'next'
import { buildPageMetadata } from '@/lib/seo'

export const metadata: Metadata = buildPageMetadata({
  path: '/divination',
  title: '占卜大廳 · 七大正統術數起盤與玄機諮詢',
  description:
    '進入中華占卜大廳，免費使用八字排盤、紫微斗數、六爻搖卦、奇門遁甲、梅花易數、風水堪輿與「玄機」AI 命理諮詢。',
  keywords: ['占卜大廳', '線上算命', '八字排盤', '紫微斗數', '六爻搖卦', '奇門遁甲', '梅花易數', '風水', '中華占卜', '玄機'],
})

export default function DivinationLayout({ children }: { children: React.ReactNode }) {
  return children
}
