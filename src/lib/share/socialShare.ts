import { T } from '@/lib/i18n'

/**
 * Social Media Sharing Engine for Xuanji
 * Supports WhatsApp, Line, X (Twitter), WeChat (Chat & Moments), Instagram (Stories & Feed), and TikTok.
 */

export type PosterRatio = '3:4' | '9:16'

export interface PosterDimensions {
  width: number
  height: number
  aspectRatio: number
  nameZh: string
  nameEn: string
  recommendedForZh: string
  recommendedForEn: string
  platforms: string[]
}

export const POSTER_RATIOS: Record<PosterRatio, PosterDimensions> = {
  '3:4': {
    width: 1080,
    height: 1440,
    aspectRatio: 3 / 4,
    nameZh: '3:4 經典籤卡',
    nameEn: '3:4 Classic Card',
    recommendedForZh: '適合 微信朋友圈 / 微信聊天 / 小紅書 / Line / WhatsApp / X',
    recommendedForEn: 'Best for WeChat Moments & Chat, Xiaohongshu, Line, WhatsApp, X',
    platforms: ['wechat_moments', 'wechat_chat', 'line', 'whatsapp', 'x'],
  },
  '9:16': {
    width: 1080,
    height: 1920,
    aspectRatio: 9 / 16,
    nameZh: '9:16 沉浸快拍',
    nameEn: '9:16 Story / Reel',
    recommendedForZh: '適合 Instagram 快拍 / TikTok 圖文 / 全螢幕',
    recommendedForEn: 'Best for Instagram Stories, TikTok Photo Mode, Mobile Fullscreen',
    platforms: ['instagram', 'tiktok'],
  },
}

export type SocialPlatform =
  | 'line'
  | 'whatsapp'
  | 'x'
  | 'wechat_moments'
  | 'wechat_chat'
  | 'instagram'
  | 'tiktok'
  | 'general'

export interface ShareCopyParams {
  typeZh: string
  typeEn: string
  motto: string
  summary: string
  subjectName?: string | null
  shareUrl: string
  lang?: string
}

/**
 * Extracts human-readable divination summary prose from either a V2 JSON payload
 * (`sections.overview`, `sectionSummaries.overview`, `interpretation`, etc.) or plain markdown.
 * Never leaks raw JSON keys like `{"version":2,"pillars":...}` onto the poster canvas or social copy.
 */
export function extractCleanReadingExcerpt(rawResult: string | null | undefined, maxLen = 110): string {
  if (!rawResult) return ''
  const trimmed = rawResult.trim()
  let candidate = ''

  if (trimmed.startsWith('{')) {
    try {
      const parsed = JSON.parse(trimmed) as Record<string, unknown>
      const sections = parsed.sections as Record<string, string> | undefined
      const sectionSummaries = parsed.sectionSummaries as Record<string, string> | undefined
      const formation = parsed.formation as { analysis?: string } | undefined
      candidate =
        sectionSummaries?.overview ||
        sections?.overview ||
        formation?.analysis ||
        (typeof parsed.interpretation === 'string' ? parsed.interpretation : '') ||
        (typeof parsed.summary === 'string' ? parsed.summary : '') ||
        (typeof parsed.overallAnalysis === 'string' ? parsed.overallAnalysis : '') ||
        (Array.isArray(parsed.keyPredictions) && (parsed.keyPredictions[0] as { event?: string })?.event
          ? String((parsed.keyPredictions[0] as { event?: string }).event)
          : '') ||
        (Array.isArray(parsed.keyAdvice) && parsed.keyAdvice[0] ? String(parsed.keyAdvice[0]) : '')
    } catch {
      candidate = ''
    }
  } else {
    candidate = trimmed
  }

  const clean = candidate
    .replace(/[#*`_\[\]()\-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()

  if (!clean) return ''
  return clean.length > maxLen ? `${clean.slice(0, maxLen)}...` : clean
}

function formatMessagingShareText(params: { title: string; motto?: string; url: string }): string {
  return [
    params.title,
    params.motto ? `「${params.motto}」` : null,
    params.url,
  ].filter(Boolean).join('\n')
}

/**
 * Builds the Line direct sharing URL scheme.
 * Opens the Line app on mobile or desktop with prefilled text & URL.
 */
export function buildLineShareUrl(params: { title: string; motto?: string; url: string }): string {
  return `https://line.me/R/msg/text/?${encodeURIComponent(formatMessagingShareText(params))}`
}

/**
 * Builds the WhatsApp universal Click-to-Chat sharing URL (`wa.me`).
 * Opens WhatsApp mobile app or WhatsApp Web with prefilled text & URL.
 */
export function buildWhatsAppShareUrl(params: { title: string; motto?: string; url: string }): string {
  return `https://wa.me/?text=${encodeURIComponent(formatMessagingShareText(params))}`
}

/**
 * Builds the Telegram share URL (`t.me/share/url`).
 */
export function buildTelegramShareUrl(params: { title: string; motto?: string; url: string }): string {
  const text = [params.title, params.motto ? `「${params.motto}」` : null].filter(Boolean).join(' ')
  const search = new URLSearchParams()
  search.set('url', params.url)
  if (text) search.set('text', text)
  return `https://t.me/share/url?${search.toString()}`
}

/**
 * Dynamically formats a sexagenary (GanZhi) year & date label from an actual
 * Date or ISO string — eliminates hardcoded years like "歲次丙午".
 */
const HEAVENLY_STEMS_ZH = ['甲', '乙', '丙', '丁', '戊', '己', '庚', '辛', '壬', '癸'] as const
const EARTHLY_BRANCHES_ZH = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'] as const
const HEAVENLY_STEMS_EN = ['Jia', 'Yi', 'Bing', 'Ding', 'Wu', 'Ji', 'Geng', 'Xin', 'Ren', 'Gui'] as const
const EARTHLY_BRANCHES_EN = ['Zi', 'Chou', 'Yin', 'Mao', 'Chen', 'Si', 'Wu', 'Wei', 'Shen', 'You', 'Xu', 'Hai'] as const

export function formatDynamicGanzhiYear(dateInput?: string | Date | null, lang = 'zh-TW'): string {
  const parsed = dateInput ? new Date(dateInput) : new Date()
  const d = Number.isNaN(parsed.getTime()) ? new Date() : parsed
  const year = d.getFullYear()
  const stemIdx = (((year - 4) % 10) + 10) % 10
  const branchIdx = (((year - 4) % 12) + 12) % 12

  const gzZh = `${HEAVENLY_STEMS_ZH[stemIdx]}${EARTHLY_BRANCHES_ZH[branchIdx]}`
  const gzEn = `${HEAVENLY_STEMS_EN[stemIdx]}-${EARTHLY_BRANCHES_EN[branchIdx]}`
  const month = d.getMonth() + 1
  const day = d.getDate()

  return T(
    lang,
    `${year} ${gzZh}年 · ${month}月${day}日`,
    `${year} · ${gzEn} Cycle`,
  )
}

function cleanTagText(raw: unknown, maxLen = 12): string {
  if (typeof raw !== 'string') return ''
  const s = raw.replace(/[\r\n]+/g, ' ').trim()
  if (!s) return ''
  return s.length > maxLen ? `${s.slice(0, maxLen - 1)}…` : s
}

/**
 * Extracts up to 3 authentic chart/hexagram metadata tags from a real V2 JSON
 * reading payload across all 7 divination systems. Returns `[]` when no
 * structured metadata exists — never fabricates hardcoded static pills.
 */
export function extractReadingPosterTags(
  divinationType: string,
  rawResult: string | null | undefined,
  lang = 'zh-TW',
): string[] {
  if (!rawResult || typeof rawResult !== 'string') return []
  const cleaned = rawResult.trim().replace(/^```json\n?/, '').replace(/\n?```$/, '')
  if (!cleaned.startsWith('{')) return []

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let parsed: Record<string, any>
  try {
    const obj = JSON.parse(cleaned)
    if (!obj || typeof obj !== 'object') return []
    parsed = obj as Record<string, unknown>
  } catch {
    return []
  }

  const effectiveType =
    (divinationType === 'other' && parsed.meihuaChart ? 'meihua' : divinationType) || ''
  const tags: string[] = []
  const push = (value: string) => {
    const t = cleanTagText(value, 14)
    if (t && !tags.includes(t) && tags.length < 3) tags.push(t)
  }

  if (effectiveType === 'bazi') {
    const stem = parsed.pillars?.day?.stem
    const elem = parsed.pillars?.day?.element || parsed.dayMaster?.element
    if (stem) {
      push(T(lang, `${stem}${elem || ''}日主`, `${stem} Day Master`))
    }
    if (parsed.formation?.name) {
      push(String(parsed.formation.name).split(/[・·]/)[0] || '')
    }
    const fav = parsed.dayMaster?.favorable ?? parsed.elements?.favorable
    if (Array.isArray(fav) && fav.length > 0) {
      push(T(lang, `喜${fav.slice(0, 2).join('')}`, `Fav: ${fav.slice(0, 2).join('/')}`))
    } else if (parsed.dayMaster?.strength) {
      push(String(parsed.dayMaster.strength))
    }
  } else if (effectiveType === 'ziwei') {
    const zc = parsed.ziweiChart
    if (zc?.fiveElementsClass) push(String(zc.fiveElementsClass))
    if (parsed.formation?.name) {
      push(String(parsed.formation.name).split(/[・·]/)[0] || '')
    } else if (zc?.soul) {
      push(T(lang, `命主${zc.soul}`, `Soul ${zc.soul}`))
    }
    if (zc?.body) {
      push(T(lang, `身主${zc.body}`, `Body ${zc.body}`))
    } else if (parsed.formation?.level) {
      push(String(parsed.formation.level))
    }
  } else if (effectiveType === 'liuyao') {
    if (parsed.originalHexagram?.fullName) push(String(parsed.originalHexagram.fullName))
    if (parsed.changedHexagram?.fullName) {
      push(T(lang, `變 ${parsed.changedHexagram.fullName}`, `→ ${parsed.changedHexagram.fullName}`))
    }
    if (parsed.outcome) push(String(parsed.outcome))
  } else if (effectiveType === 'iching') {
    const orig = parsed.hexagram?.chineseName || parsed.hexagram?.name
    const changed = parsed.variant?.chineseName || parsed.variant?.name
    if (orig) push(String(orig))
    if (changed) push(T(lang, `變 ${changed}`, `→ ${changed}`))
    if (parsed.outcome) push(String(parsed.outcome))
  } else if (effectiveType === 'meihua') {
    const mc = parsed.meihuaChart
    if (mc?.benGua?.name) push(String(mc.benGua.name))
    if (mc?.bianGua?.name) push(T(lang, `變 ${mc.bianGua.name}`, `→ ${mc.bianGua.name}`))
    if (mc?.tiYongRelation) push(String(mc.tiYongRelation))
    else if (parsed.outcome) push(String(parsed.outcome))
  } else if (effectiveType === 'qimen') {
    const qc = parsed.qimenChart || parsed.qimen
    if (qc?.roundLabel) push(String(qc.roundLabel))
    if (qc?.zhiFu) push(T(lang, `值符 ${qc.zhiFu}`, `Star ${qc.zhiFu}`))
    if (qc?.zhiShi) push(T(lang, `值使 ${qc.zhiShi}`, `Door ${qc.zhiShi}`))
    else if (parsed.outcome) push(String(parsed.outcome))
  } else if (effectiveType === 'fengshui') {
    const fc = parsed.fengshuiChart
    if (fc?.sitting && fc?.facing) {
      push(T(lang, `坐${fc.sitting}向${fc.facing}`, `${fc.sitting}→${fc.facing}`))
    }
    if (fc?.periodLabel) push(String(fc.periodLabel))
    if (parsed.outcome) push(String(parsed.outcome))
  }

  return tags
}

/**
 * Formats cultured referral invitation copy for Share-to-Earn links.
 */
export function generateInviteCopy(params: {
  shareUrl: string
  shareBonus: number
  registerBonus: number
  lang?: string
}): string {
  const lang = params.lang || 'zh-TW'
  const total = params.shareBonus + params.registerBonus
  return T(
    lang,
    `邀你體驗「中華占卜」— 融合傳統八字、紫微、六爻與當代精算的東方命理空間。\n透過專屬邀請連結註冊，立即獲得 ${total} 點永久機緣（註冊禮 ${params.registerBonus} + 好友加贈 ${params.shareBonus}）：\n${params.shareUrl}`,
    `Try Chinese Divination — classical Chinese BaZi, Zi Wei, and I Ching divination crafted for modern clarity.\nRegister via my invite link to receive ${total} permanent Karma (${params.registerBonus} welcome + ${params.shareBonus} referral bonus):\n${params.shareUrl}`,
  )
}

/**
 * Builds the X (Twitter) Web Intent share URL (`x.com/intent/post`).
 * Opens X compose sheet prefilled with title/motto text, reading URL, and optional hashtags.
 */
export function buildXShareUrl(params: {
  title: string
  motto?: string
  url: string
  hashtags?: string[]
}): string {
  const search = new URLSearchParams()
  const text = [params.title, params.motto ? `「${params.motto}」` : null].filter(Boolean).join(' ')
  search.set('text', text)
  search.set('url', params.url)
  if (params.hashtags && params.hashtags.length > 0) {
    search.set('hashtags', params.hashtags.join(','))
  }
  return `https://x.com/intent/post?${search.toString()}`
}

/**
 * Generates cultured, platform-tailored copywriting ready for one-tap copying and posting.
 */
export function generateSocialCopy(platform: SocialPlatform, params: ShareCopyParams): string {
  const lang = params.lang || 'zh-TW'
  const title = T(lang, `【中華占卜 · ${params.typeZh}】`, `【Chinese Divination · ${params.typeEn}】`)
  const motto = params.motto ? `✦ ${params.motto}` : ''
  const subject = params.subjectName ? T(lang, `命主：${params.subjectName}`, `Subject: ${params.subjectName}`) : ''
  const snippet = params.summary ? `「${params.summary.slice(0, 70)}${params.summary.length > 70 ? '...' : ''}」` : ''

  switch (platform) {
    case 'line':
      return [
        title,
        motto,
        subject,
        snippet,
        '',
        T(lang, '👉 點此查看專屬命理推演：', '👉 View full reading:'),
        params.shareUrl,
      ].filter(line => line !== null && line !== undefined).join('\n').trim()

    case 'whatsapp':
      return [
        title,
        motto,
        subject,
        snippet,
        '',
        T(lang, '👉 點此查看完整命理推演：', '👉 View full reading:'),
        params.shareUrl,
      ].filter(Boolean).join('\n')

    case 'x':
      return [
        `${title}${motto ? ` ${motto}` : ''}`,
        snippet,
        params.shareUrl,
        T(lang, '#中華占卜 #ChineseDivination #命理', '#ChineseDivination #BaZi #Astrology'),
      ].filter(Boolean).join('\n')

    case 'wechat_moments':
      return [
        T(lang, `【中華占卜 · 專屬命理籤卡】`, `【Chinese Divination · Fortune Poster】`),
        `${params.typeZh}推演：${params.motto}`,
        subject ? `👤 ${subject}` : '',
        snippet,
        '',
        T(lang, '📜 掃描海報二維碼或點擊連結親解 👇', '📜 Scan poster QR or tap link below 👇'),
        params.shareUrl,
        '',
        '#中華占卜 #東方命理 #易經八字 #每日靈籤',
      ].filter(Boolean).join('\n')

    case 'wechat_chat':
      return [
        T(lang, `【中華占卜】${params.typeZh}：${params.motto}`, `【Chinese Divination】${params.typeEn}: ${params.motto}`),
        subject ? `(${subject})` : '',
        snippet,
        T(lang, '這是我在中華占卜推演的命理解讀，點此親解：', 'Here is my divination reading from Chinese Divination:'),
        params.shareUrl,
      ].filter(Boolean).join('\n')

    case 'instagram':
      return [
        title,
        motto,
        subject ? `👤 ${subject}` : '',
        '',
        snippet,
        '',
        T(lang, '🔗 完整推演報告請見個人簡介連結或：', '🔗 Full chart & reading:'),
        params.shareUrl,
        '.',
        '#中華占卜 #ChineseDivination #八字 #命理 #易經 #紫微斗數 #東方美學 #FortuneTelling #Horoscope',
      ].filter(Boolean).join('\n')

    case 'tiktok':
      return [
        T(lang, `【中華占卜】${params.typeZh}推演：${params.motto} ✦`, `【Chinese Divination】${params.typeEn}: ${params.motto} ✦`),
        snippet,
        '',
        T(lang, '👉 點擊連結測算你的專屬命盤：', '👉 Decode your fate chart here:'),
        params.shareUrl,
        '',
        '#中華占卜 #命理 #八字算命 #紫微斗數 #國學智慧 #占卜 #命運',
      ].filter(Boolean).join('\n')

    case 'general':
    default:
      return [
        title,
        motto,
        snippet,
        '',
        params.shareUrl,
      ].filter(Boolean).join('\n')
  }
}

/**
 * Checks whether Web Share API is available in the current environment.
 */
export function canWebShare(files?: File[]): boolean {
  if (typeof navigator === 'undefined' || !navigator.share) return false
  if (files && files.length > 0 && navigator.canShare) {
    try {
      return navigator.canShare({ files })
    } catch {
      return false
    }
  }
  return true
}

/**
 * Attempts to trigger the native system share sheet (iOS/Android/macOS/Windows).
 * Gracefully falls back to false if unshared or unsupported.
 */
export async function triggerNativeShare(opts: {
  title: string
  text?: string
  url?: string
  files?: File[]
}): Promise<boolean> {
  if (typeof navigator === 'undefined' || !navigator.share) return false

  try {
    if (opts.files && opts.files.length > 0 && navigator.canShare?.({ files: opts.files })) {
      await navigator.share({
        title: opts.title,
        text: opts.text,
        files: opts.files,
      })
      return true
    }

    await navigator.share({
      title: opts.title,
      text: opts.text,
      url: opts.url,
    })
    return true
  } catch (err: unknown) {
    // AbortError indicates the user dismissed the share modal deliberately
    if (err instanceof Error && err.name === 'AbortError') {
      return false
    }
    return false
  }
}
