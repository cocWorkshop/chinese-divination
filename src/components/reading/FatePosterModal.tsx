'use client'

import { useEffect, useState, useCallback, useMemo } from 'react'
import QRCode from 'qrcode'
import toast from 'react-hot-toast'
import { T } from '@/lib/i18n'
import SectionDrawer from '@/components/results/SectionDrawer'
import ShareChannelPills, { type DirectShareAction, type CopyShareAction } from '@/components/share/ShareChannelPills'
import {
  POSTER_RATIOS,
  type PosterRatio,
  type SocialPlatform,
  extractCleanReadingExcerpt,
  extractReadingPosterTags,
  formatDynamicGanzhiYear,
  buildLineShareUrl,
  buildWhatsAppShareUrl,
  buildTelegramShareUrl,
  buildXShareUrl,
  generateSocialCopy,
  canWebShare,
  triggerNativeShare,
} from '@/lib/share/socialShare'
import { SparkleIcon, ScrollIcon, LinkIcon, CloseIcon } from '@/components/DivinationIcons'
import { typeMap, getPosterConfig } from './fatePosterConfig'
export { typeMap, getPosterConfig }

export type PosterThemeStyle = 'ink' | 'paper'

export interface FatePosterSectionProps {
  readingId: string
  shareToken?: string | null
  divinationType: string
  subjectName?: string | null
  result?: string | null
  createdAt?: string | null
  lang?: string
  /** Optional legacy modal props for backward compatibility */
  isOpen?: boolean
  onClose?: () => void
  defaultOpen?: boolean
}

async function copyToClipboardSafe(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    try {
      const textarea = document.createElement('textarea')
      textarea.value = text
      textarea.style.position = 'fixed'
      textarea.style.opacity = '0'
      document.body.appendChild(textarea)
      textarea.select()
      document.execCommand('copy')
      document.body.removeChild(textarea)
      return true
    } catch {
      return false
    }
  }
}

export default function FatePosterModal({
  readingId,
  shareToken: initialShareToken,
  divinationType,
  subjectName,
  result,
  createdAt,
  lang = 'zh-TW',
  defaultOpen = false,
}: FatePosterSectionProps) {
  const [ratio, setRatio] = useState<PosterRatio>('3:4')
  const [posterTheme, setPosterTheme] = useState<PosterThemeStyle>('ink')
  const [showSubjectName, setShowSubjectName] = useState(false)
  const [drawerOpen, setDrawerOpen] = useState(defaultOpen)
  const [zoomOpen, setZoomOpen] = useState(false)
  const [downloading, setDownloading] = useState(false)
  const [sharing, setSharing] = useState(false)
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null)
  const [previewDataUrl, setPreviewDataUrl] = useState<string | null>(null)
  const [hasNativeShare, setHasNativeShare] = useState(false)
  const [activeToken, setActiveToken] = useState<string | null>(initialShareToken || null)
  const [shareBonus, setShareBonus] = useState<number>(3)

  useEffect(() => {
    if (initialShareToken) {
      setActiveToken(initialShareToken)
    }
  }, [initialShareToken])

  // Fetch live shareBonus for accurate linkage copy
  useEffect(() => {
    fetch('/api/share/bonus')
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (typeof data?.shareBonus === 'number' && data.shareBonus > 0) {
          setShareBonus(data.shareBonus)
        }
      })
      .catch(() => {})
  }, [])

  // Close zoom lightbox on Escape
  useEffect(() => {
    if (!zoomOpen) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setZoomOpen(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [zoomOpen])

  const info = useMemo(() => getPosterConfig(divinationType), [divinationType])

  const dynamicDateLabel = useMemo(
    () => formatDynamicGanzhiYear(createdAt, lang),
    [createdAt, lang],
  )

  const realTags = useMemo(
    () => extractReadingPosterTags(divinationType, result, lang),
    [divinationType, result, lang],
  )

  // Derive a clean human-readable excerpt from either V2 JSON or plain markdown
  const cleanSummary = useMemo(() => {
    const excerpt = extractCleanReadingExcerpt(result, ratio === '9:16' ? 140 : 100)
    if (excerpt) return excerpt
    return T(
      lang,
      '古法智慧推演，洞析天時地利，指引前程明路。',
      'Classical divination wisdom illuminating current pathways.',
    )
  }, [result, ratio, lang])

  // Ensure a valid public shareToken exists so QR code and social links never 404
  const ensurePublicShareUrl = useCallback(async (): Promise<string> => {
    const origin = typeof window !== 'undefined' ? window.location.origin : 'https://chinese-divination.com'
    if (activeToken) return `${origin}/r/${activeToken}`
    try {
      const res = await fetch(`/api/readings/${readingId}/share`, { method: 'POST' })
      if (res.ok) {
        const data = await res.json()
        if (data?.token) {
          setActiveToken(data.token)
          return `${origin}/r/${data.token}`
        }
      }
    } catch {
      // Fallback if offline or unauthenticated
    }
    return `${origin}/r/${activeToken || readingId}`
  }, [activeToken, readingId])

  // Lazy-provision shareToken ONLY when the user expands the share drawer (never silently while collapsed!)
  useEffect(() => {
    if (drawerOpen && !activeToken && readingId) {
      ensurePublicShareUrl().catch(() => {})
    }
  }, [drawerOpen, activeToken, readingId, ensurePublicShareUrl])

  const shareUrl = activeToken
    ? typeof window !== 'undefined'
      ? `${window.location.origin}/r/${activeToken}`
      : `https://chinese-divination.com/r/${activeToken}`
    : null

  // Check Web Share API capability
  useEffect(() => {
    setHasNativeShare(canWebShare())
  }, [])

  // Generate theme-matched QR Code data URL only when a live shareUrl exists
  useEffect(() => {
    if (!shareUrl) {
      setQrDataUrl(null)
      return
    }
    const isPaper = posterTheme === 'paper'
    QRCode.toDataURL(shareUrl, {
      width: 200,
      margin: 1,
      color: {
        dark: isPaper ? '#261a0b' : '#E0B865',
        light: isPaper ? '#FAF8F3' : '#131419',
      },
      errorCorrectionLevel: 'M',
    })
      .then((url) => setQrDataUrl(url))
      .catch(() => {})
  }, [shareUrl, posterTheme])

  // Pure canvas renderer in Modern Oriental Sanctuary palette (Obsidian Xuan-Ink / Su-Jian Song-Ink)
  const renderCanvas = useCallback(
    async (targetRatio: PosterRatio): Promise<HTMLCanvasElement> => {
      const { width, height } = POSTER_RATIOS[targetRatio]
      const isStory = targetRatio === '9:16'
      const isPaper = posterTheme === 'paper'

      const canvas = document.createElement('canvas')
      canvas.width = width
      canvas.height = height
      const ctx = canvas.getContext('2d')
      if (!ctx) throw new Error('Canvas context unavailable')

      // Palette aligned with global design tokens (NO legacy deep navy!)
      const bgTop = isPaper ? '#F8F5EC' : '#0D0E11'
      const bgBot = isPaper ? '#EFE9DB' : '#131419'
      const gold = isPaper ? '#8F6509' : '#E0B865'
      const goldSoft = isPaper ? 'rgba(143, 101, 9, 0.24)' : 'rgba(224, 184, 101, 0.24)'
      const textMain = isPaper ? '#1C1915' : '#F5F2EB'
      const textSub = isPaper ? 'rgba(28, 25, 21, 0.78)' : 'rgba(244, 240, 232, 0.84)'
      const textMuted = isPaper ? 'rgba(28, 25, 21, 0.50)' : 'rgba(230, 226, 216, 0.52)'
      const chipBg = isPaper ? 'rgba(143, 101, 9, 0.08)' : 'rgba(224, 184, 101, 0.09)'

      // 1. Serene Ink / Paper Background
      const bgGrad = ctx.createLinearGradient(0, 0, 0, height)
      bgGrad.addColorStop(0, bgTop)
      bgGrad.addColorStop(1, bgBot)
      ctx.fillStyle = bgGrad
      ctx.fillRect(0, 0, width, height)

      // Subtle celestial orbit arc
      ctx.strokeStyle = isPaper ? 'rgba(143, 101, 9, 0.07)' : 'rgba(224, 184, 101, 0.06)'
      ctx.lineWidth = 2
      ctx.beginPath()
      ctx.arc(width / 2, isStory ? 520 : 410, 420, 0, Math.PI * 2)
      ctx.stroke()

      // 2. Single Hairline Frame + Corner Ticks
      const margin = 48
      ctx.strokeStyle = goldSoft
      ctx.lineWidth = 2
      ctx.strokeRect(margin, margin, width - margin * 2, height - margin * 2)

      ctx.strokeStyle = gold
      ctx.lineWidth = 3
      const tick = 28
      const corners: [number, number, number, number][] = [
        [margin, margin, 1, 1],
        [width - margin, margin, -1, 1],
        [width - margin, height - margin, -1, -1],
        [margin, height - margin, 1, -1],
      ]
      for (const [cx, cy, dx, dy] of corners) {
        ctx.beginPath()
        ctx.moveTo(cx, cy + dy * tick)
        ctx.lineTo(cx, cy)
        ctx.lineTo(cx + dx * tick, cy)
        ctx.stroke()
      }

      // 3. Header: Oracle Type + Real Dynamic Ganzhi Year (zero hardcoded year)
      let y = isStory ? 190 : 148
      ctx.textAlign = 'center'
      ctx.fillStyle = gold
      ctx.font = '500 28px "Noto Serif TC", "Noto Serif SC", "Songti TC", serif'
      ctx.fillText(
        T(lang, `玄 機 靈 籤  ·  ${info.zh}`, `X U A N J I  ·  ${info.en.toUpperCase()}`),
        width / 2,
        y,
      )

      y += 48
      ctx.fillStyle = textMuted
      ctx.font = '24px sans-serif'
      ctx.fillText(dynamicDateLabel, width / 2, y)

      if (showSubjectName && subjectName) {
        y += 48
        ctx.fillStyle = gold
        ctx.font = '26px "Noto Serif TC", "Noto Serif SC", serif'
        ctx.fillText(`${T(lang, '命主 · ', 'Subject · ')}${subjectName}`, width / 2, y)
      }

      // 4. Central Classical Motto Headline
      y += isStory ? 132 : 96
      ctx.fillStyle = textMain
      ctx.font = '500 54px "Noto Serif TC", "Noto Serif SC", serif'
      ctx.fillText(info.motto, width / 2, y)

      // Subtle hairline divider below headline
      y += 42
      ctx.strokeStyle = goldSoft
      ctx.lineWidth = 2
      ctx.beginPath()
      ctx.moveTo(width / 2 - 96, y)
      ctx.lineTo(width / 2 + 96, y)
      ctx.stroke()

      // 5. Authentic Extracted Chart Tags (renders ONLY real metadata; zero fake static pills)
      if (realTags.length > 0) {
        y += 74
        const tagH = 56
        const gap = 24
        ctx.font = '26px "Noto Serif TC", "Noto Serif SC", serif'
        const widths = realTags.map((t) => Math.max(176, Math.min(276, Math.ceil(ctx.measureText(t).width) + 56)))
        const totalW = widths.reduce((sum, w) => sum + w, 0) + gap * (realTags.length - 1)
        let tx = (width - totalW) / 2
        realTags.forEach((tag, idx) => {
          const w = widths[idx]
          ctx.fillStyle = chipBg
          ctx.strokeStyle = goldSoft
          ctx.lineWidth = 1.5
          ctx.beginPath()
          ctx.roundRect(tx, y - 32, w, tagH, 999)
          ctx.fill()
          ctx.stroke()
          ctx.fillStyle = gold
          ctx.textAlign = 'center'
          ctx.fillText(tag, tx + w / 2, y + 6)
          tx += w + gap
        })
      }

      // 6. Clean Reading Excerpt
      y += isStory ? 130 : 104
      ctx.fillStyle = textSub
      ctx.font = '32px "Noto Serif TC", "Noto Serif SC", serif'
      ctx.textAlign = 'left'

      const padX = 112
      const maxLineWidth = width - padX * 2
      const footerTopY = height - 246
      const maxProseY = footerTopY - 48
      const lineHeight = isStory ? 64 : 56

      const chars = cleanSummary.split('')
      let line = ''
      for (let i = 0; i < chars.length; i++) {
        const testLine = line + chars[i]
        if (ctx.measureText(testLine).width > maxLineWidth && line) {
          if (y + lineHeight > maxProseY) {
            ctx.fillText(`${line.slice(0, Math.max(1, line.length - 1))}…`, padX, y)
            line = ''
            break
          }
          ctx.fillText(line, padX, y)
          line = chars[i]
          y += lineHeight
        } else {
          line = testLine
        }
      }
      if (line && y <= maxProseY) {
        ctx.fillText(line, padX, y)
      }

      // 7. Footer Hairline
      ctx.strokeStyle = goldSoft
      ctx.lineWidth = 1.5
      ctx.beginPath()
      ctx.moveTo(100, footerTopY)
      ctx.lineTo(width - 100, footerTopY)
      ctx.stroke()

      // 8. Refined Vermillion 「玄」 Seal (Left)
      const footCenterY = footerTopY + 104
      ctx.save()
      ctx.translate(152, footCenterY)
      ctx.strokeStyle = '#b9382c'
      ctx.lineWidth = 3.5
      ctx.strokeRect(-44, -44, 88, 88)
      ctx.fillStyle = '#b9382c'
      ctx.font = '600 42px "Noto Serif TC", "Noto Serif SC", serif'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText('玄', 0, 2)
      ctx.restore()

      // Brand + Referral Linkage Hint
      ctx.textAlign = 'left'
      ctx.textBaseline = 'alphabetic'
      ctx.fillStyle = gold
      ctx.font = '500 30px "Noto Serif TC", "Noto Serif SC", serif'
      ctx.fillText('中華占卜 · chinese-divination.com', 228, footCenterY - 8)
      ctx.fillStyle = textMuted
      ctx.font = '22px sans-serif'
      ctx.fillText(
        T(lang, '掃碼查閱完整推演 · 註冊享好友機緣', 'Scan for full reading · Register for referral Karma'),
        228,
        footCenterY + 30,
      )

      // 9. Theme-Matched QR Code (Right)
      if (qrDataUrl) {
        const qrSize = 136
        const qrX = width - 100 - qrSize
        const qrY = footCenterY - qrSize / 2
        const img = new Image()
        img.src = qrDataUrl
        await new Promise((res) => {
          img.onload = res
          img.onerror = res
        })
        ctx.strokeStyle = goldSoft
        ctx.lineWidth = 1.5
        ctx.strokeRect(qrX - 4, qrY - 4, qrSize + 8, qrSize + 8)
        ctx.drawImage(img, qrX, qrY, qrSize, qrSize)
      }

      return canvas
    },
    [cleanSummary, dynamicDateLabel, info, lang, posterTheme, qrDataUrl, realTags, showSubjectName, subjectName],
  )

  const generateBlob = useCallback(
    async (targetRatio: PosterRatio): Promise<Blob | null> => {
      const canvas = await renderCanvas(targetRatio)
      return new Promise<Blob | null>((resolve) => {
        canvas.toBlob((b) => resolve(b), 'image/png')
      })
    },
    [renderCanvas],
  )

  // Update preview image when drawer opens or dependencies change
  useEffect(() => {
    if (!drawerOpen) return
    let active = true
    renderCanvas(ratio)
      .then((canvas) => {
        if (active) setPreviewDataUrl(canvas.toDataURL('image/png'))
      })
      .catch(() => {})
    return () => {
      active = false
    }
  }, [drawerOpen, qrDataUrl, ratio, renderCanvas])

  // Download high-resolution PNG
  const handleDownload = async (targetRatio?: PosterRatio) => {
    const effectiveRatio = targetRatio ?? ratio
    setDownloading(true)
    try {
      await ensurePublicShareUrl()
      const blob = await generateBlob(effectiveRatio)
      if (!blob) throw new Error('Blob generation failed')

      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      const ratioTag = effectiveRatio === '9:16' ? 'story' : 'card'
      a.download = `xuanji-fate-${divinationType}-${ratioTag}-${readingId.slice(0, 6)}.png`
      a.click()
      URL.revokeObjectURL(url)
      toast.success(
        T(
          lang,
          `已下載 ${POSTER_RATIOS[effectiveRatio].nameZh}！`,
          `Downloaded ${POSTER_RATIOS[effectiveRatio].nameEn}!`,
        ),
      )
    } catch (e) {
      console.error('Failed to generate poster:', e)
      toast.error(T(lang, '生成失敗，請重試', 'Generation failed, please retry'))
    } finally {
      setDownloading(false)
    }
  }

  // Native Web Share API invocation
  const handleNativeShare = async () => {
    setSharing(true)
    try {
      const urlToShare = await ensurePublicShareUrl()
      const blob = await generateBlob(ratio)
      if (!blob) throw new Error('Blob creation failed')

      const file = new File(
        [blob],
        `xuanji-fate-${divinationType}-${readingId.slice(0, 6)}.png`,
        { type: 'image/png' },
      )

      const success = await triggerNativeShare({
        title: T(lang, `【中華占卜】${info.zh}推演`, `【Chinese Divination】${info.en}`),
        text: `${info.motto}\n${cleanSummary}`,
        url: urlToShare,
        files: [file],
      })

      if (success) {
        toast.success(T(lang, '分享成功！', 'Shared successfully!'))
      }
    } catch (e) {
      console.error('Native share failed:', e)
      toast.error(T(lang, '分享未能開啟', 'Could not open share menu'))
    } finally {
      setSharing(false)
    }
  }

  const handleDirectUrlShare = async (
    buildUrl: (args: { title: string; motto?: string; url: string }) => string,
    labelZh: string,
    labelEn: string,
  ) => {
    const urlToShare = await ensurePublicShareUrl()
    const targetUrl = buildUrl({
      title: T(lang, `【中華占卜 · ${info.zh}】`, `【Chinese Divination · ${info.en}】`),
      motto: info.motto,
      url: urlToShare,
    })
    window.open(targetUrl, '_blank', 'noopener,noreferrer')
    toast.success(T(lang, `已開啟 ${labelZh} 分享`, `Opened ${labelEn} share`))
  }

  const handleCopyPlatformText = async (
    platform: SocialPlatform,
    labelZh: string,
    labelEn: string,
    autoRatio?: PosterRatio,
  ) => {
    if (autoRatio && autoRatio !== ratio) {
      setRatio(autoRatio)
    }
    const urlToShare = await ensurePublicShareUrl()
    const text = generateSocialCopy(platform, {
      typeZh: info.zh,
      typeEn: info.en,
      motto: info.motto,
      summary: cleanSummary,
      subjectName: showSubjectName ? subjectName : null,
      shareUrl: urlToShare,
      lang,
    })
    const ok = await copyToClipboardSafe(text)
    if (ok) {
      toast.success(
        T(lang, `已複製 ${labelZh} 分享文案與連結！`, `Copied ${labelEn} caption & link!`),
      )
    } else {
      toast.error(T(lang, '複製失敗，請手動複製', 'Copy failed'))
    }
  }

  const handleCopyLink = async () => {
    const urlToShare = await ensurePublicShareUrl()
    const ok = await copyToClipboardSafe(urlToShare)
    if (ok) {
      toast.success(T(lang, '專屬分享連結已複製！', 'Share link copied!'))
    } else {
      toast.error(T(lang, '複製失敗', 'Copy failed'))
    }
  }

  const directActions: DirectShareAction[] = [
    {
      id: 'line',
      labelZh: 'Line',
      labelEn: 'Line',
      onClick: () => {
        void handleDirectUrlShare(buildLineShareUrl, 'Line', 'Line')
      },
    },
    {
      id: 'whatsapp',
      labelZh: 'WhatsApp',
      labelEn: 'WhatsApp',
      onClick: () => {
        void handleDirectUrlShare(buildWhatsAppShareUrl, 'WhatsApp', 'WhatsApp')
      },
    },
    {
      id: 'telegram',
      labelZh: 'Telegram',
      labelEn: 'Telegram',
      onClick: () => {
        void handleDirectUrlShare(buildTelegramShareUrl, 'Telegram', 'Telegram')
      },
    },
    {
      id: 'x',
      labelZh: 'X',
      labelEn: 'X',
      onClick: () => {
        void handleDirectUrlShare(
          (args) => buildXShareUrl({ ...args, hashtags: ['ChineseDivination', '中華占卜'] }),
          'X',
          'X',
        )
      },
    },
  ]

  const copyActions: CopyShareAction[] = [
    {
      id: 'wechat',
      labelZh: '微信 / 朋友圈',
      labelEn: 'WeChat',
      tagZh: '3:4',
      tagEn: '3:4',
      onClick: () => {
        void handleCopyPlatformText('wechat_moments', '微信朋友圈', 'WeChat', '3:4')
      },
    },
    {
      id: 'instagram',
      labelZh: 'Instagram',
      labelEn: 'Instagram',
      tagZh: '9:16',
      tagEn: '9:16',
      onClick: () => {
        void handleCopyPlatformText('instagram', 'Instagram', 'Instagram', '9:16')
      },
    },
    {
      id: 'tiktok',
      labelZh: '小紅書 / TikTok',
      labelEn: 'TikTok',
      tagZh: '9:16',
      tagEn: '9:16',
      onClick: () => {
        void handleCopyPlatformText('tiktok', '小紅書 / TikTok', 'TikTok', '9:16')
      },
    },
  ]

  const segBtnCls = (active: boolean) =>
    `px-2.5 py-1 rounded-md text-xs font-serif transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-gold/60 ${
      active
        ? 'bg-[#261a0b] text-[#faf8f0] dark:bg-gold dark:text-[#191205] font-medium'
        : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
    }`

  return (
    <div className="mt-1">
      <SectionDrawer
        defaultOpen={defaultOpen}
        onToggle={setDrawerOpen}
        bordered={false}
        icon={<ScrollIcon size={16} className="text-gold" />}
        title={T(lang, '分享', 'Share')}
        subtitle={T(
          lang,
          `好友透過此分享註冊，雙方各得 +${shareBonus} 機緣`,
          `Earn +${shareBonus} Karma each when friends register`,
        )}
      >
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-5 sm:gap-7 items-start pt-2">
          {/* Left Column: Poster Preview + Minimal Dual Controls (5 cols) */}
          <div className="sm:col-span-5 flex flex-col items-center gap-2.5">
            <div className="flex flex-wrap items-center justify-center gap-1.5">
              <div className="inline-flex items-center p-0.5 rounded-lg bg-gold/5 border border-gold/20">
                <button
                  type="button"
                  onClick={() => setRatio('3:4')}
                  className={segBtnCls(ratio === '3:4')}
                >
                  {T(lang, '3:4 籤卡', '3:4 Card')}
                </button>
                <button
                  type="button"
                  onClick={() => setRatio('9:16')}
                  className={segBtnCls(ratio === '9:16')}
                >
                  {T(lang, '9:16 長圖', '9:16 Story')}
                </button>
              </div>

              <div className="inline-flex items-center p-0.5 rounded-lg bg-gold/5 border border-gold/20">
                <button
                  type="button"
                  onClick={() => setPosterTheme('ink')}
                  className={segBtnCls(posterTheme === 'ink')}
                >
                  {T(lang, '玄墨', 'Ink')}
                </button>
                <button
                  type="button"
                  onClick={() => setPosterTheme('paper')}
                  className={segBtnCls(posterTheme === 'paper')}
                >
                  {T(lang, '素箋', 'Paper')}
                </button>
              </div>
            </div>

            <button
              type="button"
              onClick={() => previewDataUrl && setZoomOpen(true)}
              className={`rounded-xl border border-gold/25 relative overflow-hidden shadow-md flex items-center justify-center w-full cursor-zoom-in transition-transform hover:-translate-y-0.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-gold/60 ${
                posterTheme === 'paper' ? 'bg-[#F8F5EC]' : 'bg-[#0D0E11]'
              } ${ratio === '9:16' ? 'max-w-[196px] aspect-[9/16]' : 'max-w-[236px] aspect-[3/4]'}`}
              title={T(lang, '點擊放大檢視海報', 'Click to inspect full poster')}
            >
              {previewDataUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={previewDataUrl}
                  alt="Chinese Divination Fate Poster"
                  className="w-full h-full object-contain select-none"
                />
              ) : (
                <div className="p-6 text-center text-gold/60 text-xs animate-pulse font-serif">
                  {T(lang, '正在繪製靈籤…', 'Rendering card…')}
                </div>
              )}
            </button>

            {subjectName && (
              <label className="inline-flex items-center gap-1.5 text-[11px] text-[var(--text-muted)] font-serif cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={showSubjectName}
                  onChange={(e) => setShowSubjectName(e.target.checked)}
                  className="accent-[var(--gold)] cursor-pointer"
                />
                <span>{T(lang, '顯示命主稱謂（預設隱藏保護隱私）', 'Show subject name on card')}</span>
              </label>
            )}

            <p className="text-[10.5px] text-[var(--text-muted)] text-center">
              {T(lang, '點擊預覽大圖 · 手機端可長按保存', 'Click to zoom · Long-press on mobile to save')}
            </p>
          </div>

          {/* Right Column: Excerpt + Unified Actions + Compact Channels + Synergy Note (7 cols) */}
          <div className="sm:col-span-7 flex flex-col space-y-4">
            <div className="pl-3.5 border-l-2 border-gold/35 space-y-1">
              <div className="text-sm font-serif text-gold font-medium">
                {T(
                  lang,
                  [info.zh, ...realTags.slice(0, 2)].join(' · '),
                  [info.en, ...realTags.slice(0, 2)].join(' · '),
                )}
              </div>
              <p className="text-xs text-[var(--text-secondary)] leading-relaxed line-clamp-3 font-serif">
                {cleanSummary}
              </p>
            </div>

            {/* Primary Actions: Unified Solid CTA + Clean Outlines */}
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  void handleDownload()
                }}
                disabled={downloading}
                className="flex-1 min-w-[136px] py-2.5 px-4 rounded-xl bg-[#261a0b] text-[#faf8f0] dark:bg-gold dark:text-[#191205] font-serif font-medium text-xs sm:text-sm hover:opacity-90 transition-opacity flex items-center justify-center gap-1.5 disabled:opacity-50 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-gold/70"
              >
                <ScrollIcon size={14} />
                <span>
                  {downloading
                    ? T(lang, '繪製中…', 'Rendering…')
                    : T(lang, '下載籤卡', 'Download Card')}
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  void handleCopyLink()
                }}
                className="py-2.5 px-3.5 rounded-xl border border-gold/25 text-[var(--text-primary)] hover:border-gold hover:text-gold hover:bg-gold/5 font-serif text-xs sm:text-sm transition-colors flex items-center justify-center gap-1.5 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-gold/60"
              >
                <LinkIcon size={13} />
                <span>{T(lang, '複製連結', 'Copy Link')}</span>
              </button>

              {hasNativeShare && (
                <button
                  type="button"
                  onClick={() => {
                    void handleNativeShare()
                  }}
                  disabled={sharing}
                  className="py-2.5 px-3.5 rounded-xl border border-gold/25 text-[var(--text-primary)] hover:border-gold hover:text-gold hover:bg-gold/5 font-serif text-xs sm:text-sm transition-colors flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-gold/60"
                  title={T(lang, '調用系統分享', 'System Share')}
                >
                  <SparkleIcon size={12} />
                  <span>{T(lang, '系統分享', 'Share')}</span>
                </button>
              )}
            </div>

            <div className="h-px bg-gold/15" />

            {/* Unified Compact Channel Pills */}
            <ShareChannelPills
              lang={lang}
              directActions={directActions}
              copyActions={copyActions}
              directTitleZh="一鍵直發"
              directTitleEn="Direct Share"
              copyTitleZh="複製配圖文案（自動切換對應比例）"
              copyTitleEn="Copy Platform Caption (Auto-fits ratio)"
            />

            {/* Referral Linkage Note */}
            <div className="pt-2.5 border-t border-gold/15 text-[11.5px] text-[var(--text-muted)] font-serif leading-relaxed">
              {T(
                lang,
                `✦ 此推演連結已自動附帶您的邀請碼；好友查閱後註冊，雙方將自動獲得 +${shareBonus} 永久機緣（同步計入術數修為）。`,
                `✦ Your invite code is automatically linked here — when friends register after viewing, you both earn +${shareBonus} permanent Karma.`,
              )}
            </div>
          </div>
        </div>
      </SectionDrawer>

      {/* Fullscreen Poster Lightbox */}
      {zoomOpen && previewDataUrl && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 sm:p-8"
          onClick={() => setZoomOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-label={T(lang, '預覽專屬籤卡', 'Poster preview')}
        >
          <div
            className="relative max-h-[90vh] flex flex-col items-center gap-3"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setZoomOpen(false)}
              className="absolute -top-3 -right-3 w-8 h-8 rounded-full bg-[#131418] border border-gold/30 text-[var(--text-primary)] hover:text-gold flex items-center justify-center cursor-pointer"
              aria-label={T(lang, '關閉預覽', 'Close preview')}
            >
              <CloseIcon size={14} />
            </button>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={previewDataUrl}
              alt="Chinese Divination Fate Poster Preview"
              className="max-h-[82vh] w-auto rounded-xl border border-gold/30 shadow-2xl"
            />
          </div>
        </div>
      )}
    </div>
  )
}
