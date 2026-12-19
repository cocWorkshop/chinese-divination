import type { Metadata } from 'next'
import { buildPageMetadata } from '@/lib/seo'

export const metadata: Metadata = buildPageMetadata({
  path: '/wiki',
  title: '易學知識庫 · 八字・紫微・易經・奇門・風水典籍',
  description:
    '中華占卜易學知識庫：系統收錄八字命理、紫微斗數、易經六十四卦、奇門遁甲、六爻、梅花易數與風水堪輿的古典原理與實踐指南。',
  keywords: ['易學知識庫', '八字教學', '紫微斗數入門', '易經知識', '奇門遁甲', '六爻', '梅花易數', '風水', '中華占卜'],
})

export default function WikiLayout({ children }: { children: React.ReactNode }) {
  return children
}
