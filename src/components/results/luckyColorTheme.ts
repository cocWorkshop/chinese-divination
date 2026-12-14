/**
 * Maps a natural-language lucky color label (Traditional/Simplified Chinese or English)
 * to a dual-theme high-contrast text color class and matching live swatch dot class.
 */
export function resolveLuckyColorStyle(rawColor: string): { text: string; dot: string } {
  const c = rawColor.trim().toLowerCase()
  if (/(翠|綠|绿|翡|森|橄欖|橄榄|草|碧綠|碧绿|青綠|青绿|green|emerald|jade|olive|sage|mint)/.test(c)) {
    return { text: 'text-emerald-700 dark:text-emerald-400', dot: 'bg-emerald-600 dark:bg-emerald-400' }
  }
  if (/(靛|藏青|藏藍|藏蓝|寶藍|宝蓝|深藍|深蓝|indigo|navy|cobalt)/.test(c)) {
    return { text: 'text-indigo-700 dark:text-indigo-300', dot: 'bg-indigo-600 dark:bg-indigo-400' }
  }
  if (/(青|碧|湖|松石|孔雀|cyan|teal|turquoise|aqua)/.test(c)) {
    return { text: 'text-teal-700 dark:text-teal-300', dot: 'bg-teal-600 dark:bg-teal-400' }
  }
  if (/(藍|蓝|天|海|蔚|blue|sky|azure)/.test(c)) {
    return { text: 'text-sky-700 dark:text-sky-400', dot: 'bg-sky-600 dark:bg-sky-400' }
  }
  if (/(粉|桃|櫻|樱|玫|藕|胭|pink|peach|blush|magenta)/.test(c)) {
    return { text: 'text-pink-700 dark:text-pink-300', dot: 'bg-pink-500 dark:bg-pink-400' }
  }
  if (/(紅|红|朱|絳|绛|緋|绯|丹|赤|珊瑚|棗|枣|酒|red|crimson|vermilion|coral|burgundy|scarlet|rose)/.test(c)) {
    return { text: 'text-rose-700 dark:text-rose-400', dot: 'bg-rose-600 dark:bg-rose-400' }
  }
  if (/(紫|薰|丁香|羅蘭|罗兰|葡萄|purple|violet|lavender|plum)/.test(c)) {
    return { text: 'text-violet-700 dark:text-violet-300', dot: 'bg-violet-600 dark:bg-violet-400' }
  }
  if (/(橙|橘|桔|杏|琥珀|orange|tangerine|apricot)/.test(c)) {
    return { text: 'text-orange-700 dark:text-orange-300', dot: 'bg-orange-500 dark:bg-orange-400' }
  }
  if (/(棕|褐|咖|焦糖|大地|赭|栗|檀|土|brown|coffee|caramel|bronze|earth|taupe)/.test(c)) {
    return { text: 'text-amber-800 dark:text-amber-400', dot: 'bg-amber-800 dark:bg-amber-500' }
  }
  if (/(黃|黄|金|米|香檳|香槟|卡其|駝|驼|yellow|gold|amber|ochre|cream|beige|khaki)/.test(c)) {
    return { text: 'text-amber-700 dark:text-amber-300', dot: 'bg-amber-500 dark:bg-amber-400' }
  }
  if (/(黑|玄|墨|炭|烏|乌|曜|black|obsidian|charcoal|ink)/.test(c)) {
    return { text: 'text-slate-900 dark:text-slate-200', dot: 'bg-slate-900 dark:bg-slate-400 ring-1 ring-gold/40' }
  }
  if (/(白|素|象牙|珍珠|銀|银|灰|white|ivory|pearl|silver|gray|grey)/.test(c)) {
    return { text: 'text-slate-600 dark:text-slate-200', dot: 'bg-slate-300 dark:bg-slate-200 ring-1 ring-slate-500/40' }
  }
  return { text: 'text-[var(--text-primary)]', dot: 'bg-gold' }
}
