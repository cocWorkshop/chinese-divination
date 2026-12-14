/**
 * Lightweight client-safe MeiHua (梅花易數) Congenital BaGua & 64-Hexagram
 * preview calculator. Kept strictly mathematically identical to
 * `calculateMeihuaByNumbers()` in `src/lib/meihuaCalculator.ts`.
 */

export interface BaGuaTrigramInfo {
  idx: number       // 1..8 (先天八卦數)
  symbol: string    // ☰ .. ☷
  nameZh: string    // 乾 .. 坤
  nameEn: string    // Qian .. Kun
  natureZh: string  // 天 .. 地
  elementZh: string // 金/火/木/水/土
  elementEn: string // Metal/Fire/Wood/Water/Earth
  lines: [number, number, number] // bottom -> top: 1=Yang, 0=Yin
}

export const CONGENITAL_BAGUA: readonly BaGuaTrigramInfo[] = [
  { idx: 1, symbol: '☰', nameZh: '乾', nameEn: 'Qian', natureZh: '天', elementZh: '金', elementEn: 'Metal', lines: [1, 1, 1] },
  { idx: 2, symbol: '☱', nameZh: '兌', nameEn: 'Dui',  natureZh: '澤', elementZh: '金', elementEn: 'Metal', lines: [1, 1, 0] },
  { idx: 3, symbol: '☲', nameZh: '離', nameEn: 'Li',   natureZh: '火', elementZh: '火', elementEn: 'Fire',  lines: [1, 0, 1] },
  { idx: 4, symbol: '☳', nameZh: '震', nameEn: 'Zhen', natureZh: '雷', elementZh: '木', elementEn: 'Wood',  lines: [1, 0, 0] },
  { idx: 5, symbol: '☴', nameZh: '巽', nameEn: 'Xun',  natureZh: '風', elementZh: '木', elementEn: 'Wood',  lines: [0, 1, 1] },
  { idx: 6, symbol: '☵', nameZh: '坎', nameEn: 'Kan',  natureZh: '水', elementZh: '水', elementEn: 'Water', lines: [0, 1, 0] },
  { idx: 7, symbol: '☶', nameZh: '艮', nameEn: 'Gen',  natureZh: '山', elementZh: '土', elementEn: 'Earth', lines: [0, 0, 1] },
  { idx: 8, symbol: '☷', nameZh: '坤', nameEn: 'Kun',  natureZh: '地', elementZh: '土', elementEn: 'Earth', lines: [0, 0, 0] },
] as const

// 64 Hexagram names keyed by `${upperIdx}-${lowerIdx}` (Traditional Chinese)
const HEXAGRAM_NAMES_ZH: Record<string, string> = {
  '1-1': '乾為天', '1-2': '天澤履', '1-3': '天火同人', '1-4': '天雷無妄',
  '1-5': '天風姤', '1-6': '天水訟', '1-7': '天山遯', '1-8': '天地否',
  '2-1': '澤天夬', '2-2': '兌為澤', '2-3': '澤火革', '2-4': '澤雷隨',
  '2-5': '澤風大過', '2-6': '澤水困', '2-7': '澤山咸', '2-8': '澤地萃',
  '3-1': '火天大有', '3-2': '火澤睽', '3-3': '離為火', '3-4': '火雷噬嗑',
  '3-5': '火風鼎', '3-6': '火水未濟', '3-7': '火山旅', '3-8': '火地晉',
  '4-1': '雷天大壯', '4-2': '雷澤歸妹', '4-3': '雷火豐', '4-4': '震為雷',
  '4-5': '雷風恆', '4-6': '雷水解', '4-7': '雷山小過', '4-8': '雷地豫',
  '5-1': '風天小畜', '5-2': '風澤中孚', '5-3': '風火家人', '5-4': '風雷益',
  '5-5': '巽為風', '5-6': '風水渙', '5-7': '風山漸', '5-8': '風地觀',
  '6-1': '水天需', '6-2': '水澤節', '6-3': '水火既濟', '6-4': '水雷屯',
  '6-5': '水風井', '6-6': '坎為水', '6-7': '水山蹇', '6-8': '水地比',
  '7-1': '山天大畜', '7-2': '山澤損', '7-3': '山火賁', '7-4': '山雷頤',
  '7-5': '山風蠱', '7-6': '山水蒙', '7-7': '艮為山', '7-8': '山地剝',
  '8-1': '地天泰', '8-2': '地澤臨', '8-3': '地火明夷', '8-4': '地雷復',
  '8-5': '地風升', '8-6': '地水師', '8-7': '地山謙', '8-8': '坤為地',
}

function modToRange(n: number, mod: number): number {
  const r = n % mod
  return r === 0 ? mod : r
}

export function getMeihuaTrigram(num: number): BaGuaTrigramInfo {
  const safe = Math.max(1, Math.round(Math.abs(Number.isFinite(num) ? num : 1)))
  const idx = modToRange(safe, 8)
  return CONGENITAL_BAGUA[idx - 1]
}

export interface MeihuaHexagramPreview {
  upper: BaGuaTrigramInfo
  lower: BaGuaTrigramInfo
  changingLine: number // 1..6 (bottom to top)
  hexNameZh: string
  hexNameEn: string
  lines: [number, number, number, number, number, number] // bottom -> top
}

export function computeMeihuaPreview(num1: number, num2: number): MeihuaHexagramPreview {
  const n1 = Math.max(1, Math.round(Math.abs(Number.isFinite(num1) ? num1 : 1)))
  const n2 = Math.max(1, Math.round(Math.abs(Number.isFinite(num2) ? num2 : 1)))
  const upper = getMeihuaTrigram(n1)
  const lower = getMeihuaTrigram(n2)
  const changingLine = modToRange(n1 + n2, 6)
  const key = `${upper.idx}-${lower.idx}`
  const hexNameZh = HEXAGRAM_NAMES_ZH[key] || `${upper.natureZh}${lower.natureZh}卦`
  const hexNameEn = `${upper.nameEn} over ${lower.nameEn}`
  const lines: [number, number, number, number, number, number] = [
    lower.lines[0],
    lower.lines[1],
    lower.lines[2],
    upper.lines[0],
    upper.lines[1],
    upper.lines[2],
  ]

  return { upper, lower, changingLine, hexNameZh, hexNameEn, lines }
}
