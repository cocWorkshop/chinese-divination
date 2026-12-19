/**
 * Canonical divination service catalog shared between `/divination` and
 * Homepage Page 2 (`src/app/page.tsx`) so card titles and descriptions stay
 * strictly identical across both surfaces.
 */

export type DivinationServiceId =
  | 'bazi'
  | 'liuyao'
  | 'iching'
  | 'ziwei'
  | 'qimen'
  | 'fengshui'
  | 'meihua'

export interface DivinationServiceCopy {
  twName: string
  enName: string
  twDesc: string
  enDesc: string
}

export const DIVINATION_SERVICE_CATALOG: Record<DivinationServiceId, DivinationServiceCopy> = {
  bazi: {
    twName: '八字命理',
    enName: 'BaZi (Four Pillars)',
    twDesc: '以生辰八字為基礎，分析命主的命運走向、性格特點、事業財運與婚姻',
    enDesc: 'Analyze destiny through birth date and time — career, wealth, relationships and personality',
  },
  liuyao: {
    twName: '六爻占卜',
    enName: 'Liu Yao Divination',
    twDesc: '以銅錢搖卦起六爻，配合六親、世應、用神，精準斷事吉凶',
    enDesc: 'Cast hexagrams with coins, analyze six lines with six relatives for precise event prediction',
  },
  iching: {
    twName: '易經占卜',
    enName: 'I Ching Oracle',
    twDesc: '通過六十四卦解讀當下疑惑，洞察事物發展趨勢，指引前行方向',
    enDesc: 'Consult the 64 hexagrams for insight on current situations and future trends',
  },
  ziwei: {
    twName: '紫微斗數',
    enName: 'Zi Wei Dou Shu',
    twDesc: '以出生時間排列星盤，分析十二宮位，全面揭示人生各方面的吉凶',
    enDesc: 'Birth chart of stars across 12 palaces — a comprehensive life analysis system',
  },
  qimen: {
    twName: '奇門遁甲',
    enName: 'Qi Men Dun Jia',
    twDesc: '古代最高級預測術，用於擇時、選地、謀事，把握最佳時機',
    enDesc: 'Advanced divination for timing decisions, choosing directions, and strategic planning',
  },
  fengshui: {
    twName: '風水佈局',
    enName: 'Feng Shui',
    twDesc: '分析居所風水格局，優化環境氣場，助旺家宅運勢與健康財運',
    enDesc: 'Analyze your home or office layout to optimize energy flow and improve luck',
  },
  meihua: {
    twName: '梅花易數',
    enName: 'Plum Blossom',
    twDesc: '以數起卦，體用生克，精準預測具體事項',
    enDesc: 'Plum Blossom numerology for precise event prediction',
  },
}
