import { describe, it, expect, vi, beforeEach } from 'vitest'
import {
  POSTER_RATIOS,
  buildLineShareUrl,
  buildWhatsAppShareUrl,
  buildTelegramShareUrl,
  buildXShareUrl,
  formatDynamicGanzhiYear,
  extractReadingPosterTags,
  generateInviteCopy,
  generateSocialCopy,
  canWebShare,
  triggerNativeShare,
  type ShareCopyParams,
} from '../socialShare'

describe('socialShare engine', () => {
  const mockParams: ShareCopyParams = {
    typeZh: '四柱命局',
    typeEn: 'Four Pillars Chart',
    motto: '逢凶化吉 · 貴人照臨',
    summary: '日主丁火生於寅月，印旺得時，得木火相生之氣，貴人常隨。',
    subjectName: '張道長',
    shareUrl: 'https://chinese-divination.com/r/test_token_123',
    lang: 'zh-TW',
  }

  describe('POSTER_RATIOS', () => {
    it('defines correct 3:4 and 9:16 aspect ratios and pixel dimensions', () => {
      expect(POSTER_RATIOS['3:4'].width).toBe(1080)
      expect(POSTER_RATIOS['3:4'].height).toBe(1440)
      expect(POSTER_RATIOS['3:4'].aspectRatio).toBeCloseTo(0.75)

      expect(POSTER_RATIOS['9:16'].width).toBe(1080)
      expect(POSTER_RATIOS['9:16'].height).toBe(1920)
      expect(POSTER_RATIOS['9:16'].aspectRatio).toBeCloseTo(0.5625)
    })

    it('associates appropriate target platforms with each ratio', () => {
      expect(POSTER_RATIOS['3:4'].platforms).toContain('wechat_moments')
      expect(POSTER_RATIOS['3:4'].platforms).toContain('line')
      expect(POSTER_RATIOS['3:4'].platforms).toContain('whatsapp')
      expect(POSTER_RATIOS['3:4'].platforms).toContain('x')
      expect(POSTER_RATIOS['9:16'].platforms).toContain('instagram')
      expect(POSTER_RATIOS['9:16'].platforms).toContain('tiktok')
    })
  })

  describe('buildLineShareUrl, buildWhatsAppShareUrl & buildXShareUrl', () => {
    it('creates an encoded URL scheme that opens Line chat with title, motto and url', () => {
      const lineUrl = buildLineShareUrl({
        title: '【玄機靈籤 · 四柱命局】',
        motto: '逢凶化吉 · 貴人照臨',
        url: 'https://chinese-divination.com/r/test_token_123',
      })

      expect(lineUrl.startsWith('https://line.me/R/msg/text/?')).toBe(true)
      const decoded = decodeURIComponent(lineUrl.replace('https://line.me/R/msg/text/?', ''))
      expect(decoded).toContain('【玄機靈籤 · 四柱命局】')
      expect(decoded).toContain('「逢凶化吉 · 貴人照臨」')
      expect(decoded).toContain('https://chinese-divination.com/r/test_token_123')
    })

    it('creates a WhatsApp wa.me universal Click-to-Chat URL with encoded text and reading url', () => {
      const waUrl = buildWhatsAppShareUrl({
        title: '【玄機靈籤 · 四柱命局】',
        motto: '逢凶化吉 · 貴人照臨',
        url: 'https://chinese-divination.com/r/test_token_123',
      })

      expect(waUrl.startsWith('https://wa.me/?text=')).toBe(true)
      const decoded = decodeURIComponent(waUrl.replace('https://wa.me/?text=', ''))
      expect(decoded).toContain('【玄機靈籤 · 四柱命局】')
      expect(decoded).toContain('「逢凶化吉 · 貴人照臨」')
      expect(decoded).toContain('https://chinese-divination.com/r/test_token_123')
    })

    it('creates an X (Twitter) intent/post share URL with text, reading url, and optional hashtags', () => {
      const xUrl = buildXShareUrl({
        title: '【Xuanji Oracle · Four Pillars Chart】',
        motto: '逢凶化吉 · 貴人照臨',
        url: 'https://chinese-divination.com/r/test_token_123',
        hashtags: ['Xuanji', 'ChineseDivination'],
      })

      const parsed = new URL(xUrl)
      expect(parsed.origin + parsed.pathname).toBe('https://x.com/intent/post')
      expect(parsed.searchParams.get('text')).toContain('【Xuanji Oracle · Four Pillars Chart】')
      expect(parsed.searchParams.get('text')).toContain('「逢凶化吉 · 貴人照臨」')
      expect(parsed.searchParams.get('url')).toBe('https://chinese-divination.com/r/test_token_123')
      expect(parsed.searchParams.get('hashtags')).toBe('Xuanji,ChineseDivination')
    })
  })

  describe('generateSocialCopy', () => {
    it('formats WeChat Moments copy with hashtags, subject and QR call to action', () => {
      const copy = generateSocialCopy('wechat_moments', mockParams)
      expect(copy).toContain('【中華占卜 · 專屬命理籤卡】')
      expect(copy).toContain('四柱命局推演：逢凶化吉 · 貴人照臨')
      expect(copy).toContain('👤 命主：張道長')
      expect(copy).toContain('掃描海報二維碼')
      expect(copy).toContain('#中華占卜')
      expect(copy).toContain('#每日靈籤')
    })

    it('formats WeChat Chat copy concisely for 1-to-1 conversation', () => {
      const copy = generateSocialCopy('wechat_chat', mockParams)
      expect(copy).toContain('【中華占卜】四柱命局：逢凶化吉 · 貴人照臨')
      expect(copy).toContain('(命主：張道長)')
      expect(copy).toContain('這是我在中華占卜推演的命理解讀')
    })

    it('formats Instagram copy with rich hashtags for engagement', () => {
      const copy = generateSocialCopy('instagram', mockParams)
      expect(copy).toContain('【中華占卜 · 四柱命局】')
      expect(copy).toContain('#ChineseDivination')
      expect(copy).toContain('#FortuneTelling')
      expect(copy).toContain('#紫微斗數')
    })

    it('formats TikTok copy with viral phrasing and divination tags', () => {
      const copy = generateSocialCopy('tiktok', mockParams)
      expect(copy).toContain('【中華占卜】四柱命局推演：逢凶化吉 · 貴人照臨 ✦')
      expect(copy).toContain('👉 點擊連結測算你的專屬命盤：')
      expect(copy).toContain('#八字算命')
      expect(copy).toContain('#國學智慧')
    })

    it('formats Line copy cleanly with clear CTA', () => {
      const copy = generateSocialCopy('line', mockParams)
      expect(copy).toContain('【中華占卜 · 四柱命局】')
      expect(copy).toContain('✦ 逢凶化吉 · 貴人照臨')
      expect(copy).toContain('👉 點此查看專屬命理推演：')
    })

    it('formats WhatsApp and X copy concisely with localized CTAs', () => {
      const waCopy = generateSocialCopy('whatsapp', mockParams)
      expect(waCopy).toContain('【中華占卜 · 四柱命局】')
      expect(waCopy).toContain('👉 點此查看完整命理推演：')
      expect(waCopy).toContain(mockParams.shareUrl)

      const xCopyZh = generateSocialCopy('x', mockParams)
      expect(xCopyZh).toContain('【中華占卜 · 四柱命局】')
      expect(xCopyZh).toContain('#中華占卜 #ChineseDivination #命理')
      expect(xCopyZh).toContain(mockParams.shareUrl)

      const xCopyEn = generateSocialCopy('x', { ...mockParams, lang: 'en' })
      expect(xCopyEn).toContain('【Chinese Divination · Four Pillars Chart】')
      expect(xCopyEn).toContain('#ChineseDivination #BaZi #Astrology')
    })

    it('supports English localization', () => {
      const copyEn = generateSocialCopy('instagram', {
        ...mockParams,
        lang: 'en',
      })
      expect(copyEn).toContain('【Chinese Divination · Four Pillars Chart】')
      expect(copyEn).toContain('Subject: 張道長')
      expect(copyEn).toContain('Full chart & reading:')
    })
  })

  describe('canWebShare & triggerNativeShare', () => {
    beforeEach(() => {
      vi.restoreAllMocks()
    })

    it('returns false when navigator.share is absent', () => {
      const nav = global.navigator as any
      const origShare = nav.share
      delete nav.share
      expect(canWebShare()).toBe(false)
      nav.share = origShare
    })

    it('invokes navigator.share with files when supported', async () => {
      const mockShare = vi.fn().mockResolvedValue(undefined)
      const mockCanShare = vi.fn().mockReturnValue(true)

      const nav = global.navigator as any
      nav.share = mockShare
      nav.canShare = mockCanShare

      const mockFile = new File(['fake-image'], 'poster.png', { type: 'image/png' })
      const res = await triggerNativeShare({
        title: 'Xuanji Poster',
        text: 'Divine chart',
        files: [mockFile],
      })

      expect(res).toBe(true)
      expect(mockShare).toHaveBeenCalledWith({
        title: 'Xuanji Poster',
        text: 'Divine chart',
        files: [mockFile],
      })
    })

    it('gracefully handles AbortError (user dismissed share sheet)', async () => {
      const abortError = new Error('Share canceled')
      abortError.name = 'AbortError'
      const mockShare = vi.fn().mockRejectedValue(abortError)

      const nav = global.navigator as any
      nav.share = mockShare

      const res = await triggerNativeShare({
        title: 'Xuanji Poster',
        url: 'https://example.com',
      })

      expect(res).toBe(false)
    })
  })

  describe('buildTelegramShareUrl, formatDynamicGanzhiYear, extractReadingPosterTags & generateInviteCopy', () => {
    it('builds a valid Telegram share URL with text and reading url', () => {
      const tgUrl = buildTelegramShareUrl({
        title: '【玄機靈籤 · 四柱命局】',
        motto: '逢凶化吉 · 貴人照臨',
        url: 'https://chinese-divination.com/r/abc123',
      })
      const parsed = new URL(tgUrl)
      expect(parsed.origin + parsed.pathname).toBe('https://t.me/share/url')
      expect(parsed.searchParams.get('url')).toBe('https://chinese-divination.com/r/abc123')
      expect(parsed.searchParams.get('text')).toContain('逢凶化吉')
    })

    it('dynamically formats sexagenary Ganzhi years from actual dates without hardcoding', () => {
      expect(formatDynamicGanzhiYear('2026-06-15T00:00:00Z', 'zh-TW')).toContain('2026 丙午年')
      expect(formatDynamicGanzhiYear('2027-06-15T00:00:00Z', 'zh-TW')).toContain('2027 丁未年')
      expect(formatDynamicGanzhiYear('2027-06-15T00:00:00Z', 'en')).toBe('2027 · Ding-Wei Cycle')
    })

    it('extracts authentic chart tags across divination systems and returns [] on plain text (no fake tags)', () => {
      const baziTags = extractReadingPosterTags(
        'bazi',
        JSON.stringify({
          pillars: { day: { stem: '乙', element: '木' } },
          formation: { name: '殺印相生格' },
          dayMaster: { favorable: ['木', '水'] },
        }),
        'zh-TW',
      )
      expect(baziTags).toEqual(['乙木日主', '殺印相生格', '喜木水'])

      const ziweiTags = extractReadingPosterTags(
        'ziwei',
        JSON.stringify({
          ziweiChart: { fiveElementsClass: '水二局', soul: '祿存', body: '文昌' },
          formation: { name: '殺破狼格' },
        }),
        'zh-TW',
      )
      expect(ziweiTags).toEqual(['水二局', '殺破狼格', '身主文昌'])

      const liuyaoTags = extractReadingPosterTags(
        'liuyao',
        JSON.stringify({
          originalHexagram: { fullName: '水火既濟' },
          changedHexagram: { fullName: '澤火革' },
          outcome: '吉',
        }),
        'zh-TW',
      )
      expect(liuyaoTags).toEqual(['水火既濟', '變 澤火革', '吉'])

      // Never fabricates static tags when no structured JSON exists
      expect(extractReadingPosterTags('bazi', 'Plain markdown text without JSON', 'zh-TW')).toEqual([])
    })

    it('formats bilateral invite copy with combined Karma reward', () => {
      const copy = generateInviteCopy({
        shareUrl: 'https://chinese-divination.com/share/abc123',
        shareBonus: 3,
        registerBonus: 6,
        lang: 'zh-TW',
      })
      expect(copy).toContain('9 點永久機緣')
      expect(copy).toContain('https://chinese-divination.com/share/abc123')
    })
  })
})
