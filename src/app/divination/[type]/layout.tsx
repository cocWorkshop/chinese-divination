import type { Metadata } from 'next'
import { buildPageMetadata } from '@/lib/seo'

const TYPE_SEO: Record<
  string,
  { title: string; description: string; ogImage: string; keywords: string[] }
> = {
  bazi: {
    title: '八字命理排盤起盤 · BaZi Calculator',
    description: '輸入生辰與出生地，透過真太陽時校正完成四柱八字排盤、十神強弱、大運流年與專業解讀。',
    ogImage: '/og-bazi.png',
    keywords: ['八字排盤', '四柱八字', '真太陽時', '大運流年', 'BaZi', '中華占卜'],
  },
  ziwei: {
    title: '紫微斗數排盤起盤 · Zi Wei Dou Shu',
    description: '輸入出生時間完成紫微斗數十二宮安星排盤，詳解十四主星、四化飛星與十年大限走勢。',
    ogImage: '/og-ziwei.png',
    keywords: ['紫微斗數排盤', '十二宮', '十四主星', '四化飛星', 'Zi Wei Dou Shu', '中華占卜'],
  },
  liuyao: {
    title: '六爻銅錢搖卦 · Liu Yao Coin Casting',
    description: '依傳統古法三枚銅錢六擲起卦，自動裝卦納甲、世應六親六神與動爻變卦深度解析。',
    ogImage: '/og-liuyao.png',
    keywords: ['六爻搖卦', '銅錢起卦', '文王卦', '六親六神', 'Liu Yao', '中華占卜'],
  },
  qimen: {
    title: '奇門遁甲線上排盤 · Qi Men Dun Jia',
    description: '精確起出奇門遁甲時空局盤，詳解九宮八卦、八門九星八神與三奇六儀運籌方位。',
    ogImage: '/og-qimen.png',
    keywords: ['奇門遁甲排盤', '八門九星', '三奇六儀', '擇吉', 'Qi Men Dun Jia', '中華占卜'],
  },
  meihua: {
    title: '梅花易數線上起卦 · Mei Hua Yi Shu',
    description: '支援時間、報數與轉盤取數起卦，依先天八卦推演本卦、互卦、變卦與體用五行生克。',
    ogImage: '/og-meihua.png',
    keywords: ['梅花易數', '報數起卦', '先天八卦', '體用生克', 'Mei Hua Yi Shu', '中華占卜'],
  },
  fengshui: {
    title: '陽宅風水堪輿佈局 · Feng Shui Analysis',
    description: '依據房屋坐向、格局與九宮飛星推演居家或辦公環境氣場，提供財位文昌與化煞建議。',
    ogImage: '/og-fengshui.png',
    keywords: ['陽宅風水', '風水佈局', '九宮飛星', '財位', 'Feng Shui', '中華占卜'],
  },
  iching: {
    title: '易經六十四卦起卦 · I Ching Oracle',
    description: '承襲《周易》六十四卦古法起卦，結合卦辭、爻辭與《十翼》智慧為當下困惑指點迷津。',
    ogImage: '/og-iching.png',
    keywords: ['易經起卦', '周易六十四卦', '卦辭爻辭', 'I Ching', '中華占卜'],
  },
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ type: string }>
}): Promise<Metadata> {
  const { type } = await params
  const entry = TYPE_SEO[type]
  if (!entry) {
    return buildPageMetadata({
      path: `/divination/${type}`,
      title: '術數起盤推演',
      description: '中華占卜線上傳統術數排盤與專業命理解讀。',
    })
  }
  return buildPageMetadata({
    path: `/divination/${type}`,
    title: entry.title,
    description: entry.description,
    ogImage: entry.ogImage,
    keywords: entry.keywords,
  })
}

export default function DivinationTypeLayout({ children }: { children: React.ReactNode }) {
  return children
}
