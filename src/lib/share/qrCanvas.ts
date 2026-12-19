import QRCode from 'qrcode'
import { T } from '@/lib/i18n'
import { formatDynamicGanzhiYear } from './socialShare'

export interface QrThemePalette {
  dark: string
  light: string
  sealBorder: string
  sealText: string
}

/**
 * Dual-theme QR palette aligned with Obsidian Xuan-Ink (Dark) and Su-Jian Song-Ink (Light).
 */
export function getQrThemePalette(theme: 'dark' | 'light'): QrThemePalette {
  if (theme === 'light') {
    return {
      dark: '#261a0b',
      light: '#FAF8F3',
      sealBorder: 'rgba(148, 106, 11, 0.55)',
      sealText: '#946A0B',
    }
  }
  return {
    dark: '#E0B865',
    light: '#0B0C0E',
    sealBorder: 'rgba(224, 184, 101, 0.55)',
    sealText: '#E0B865',
  }
}

/**
 * Renders a high-contrast QR code onto a Canvas with a pure-Canvas modern serif
 * 「玄」 seal in the center. Eliminates broken external SVG image loads that
 * previously left a blank black circle in the middle of the QR code.
 */
export async function renderQrWithXuanSeal(
  canvas: HTMLCanvasElement,
  url: string,
  theme: 'dark' | 'light',
  size = 352,
  displaySize?: number,
): Promise<void> {
  const palette = getQrThemePalette(theme)

  await QRCode.toCanvas(canvas, url, {
    width: size,
    margin: 2,
    color: { dark: palette.dark, light: palette.light },
    errorCorrectionLevel: 'H',
  })

  // QRCode.toCanvas mutates canvas.style.width/height to `size + 'px'`,
  // which overrides Tailwind utility classes (e.g. w-[176px]) and blows the
  // 2x Retina backing canvas out of its container. Always reset inline style
  // to the intended CSS display size (or clear it so CSS classes govern).
  if (canvas.style) {
    canvas.style.width = displaySize ? `${displaySize}px` : ''
    canvas.style.height = displaySize ? `${displaySize}px` : ''
  }

  const ctx = canvas.getContext('2d')
  if (!ctx) return

  const cx = canvas.width / 2
  const cy = canvas.height / 2
  const radius = Math.round(canvas.width * 0.115)

  // Clean circular clearing halo matching QR background
  ctx.save()
  ctx.fillStyle = palette.light
  ctx.beginPath()
  ctx.arc(cx, cy, radius + Math.max(4, Math.round(canvas.width * 0.018)), 0, Math.PI * 2)
  ctx.fill()

  // Refined hairline gold ring
  ctx.strokeStyle = palette.sealBorder
  ctx.lineWidth = Math.max(2, canvas.width * 0.007)
  ctx.beginPath()
  ctx.arc(cx, cy, radius, 0, Math.PI * 2)
  ctx.stroke()

  // Crisp modern Songti 「玄」 glyph
  ctx.fillStyle = palette.sealText
  ctx.font = `500 ${Math.round(radius * 1.12)}px "Noto Serif TC", "Songti TC", "STSong", Georgia, serif`
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText('玄', cx, cy + Math.round(radius * 0.04))
  ctx.restore()
}

/**
 * Renders a crisp 1080×1440 (3:4) downloadable "Xuanji Invite Card" PNG
 * combining the referral QR code, live bilateral Karma reward, and Modern
 * Oriental Sanctuary typography.
 */
export async function renderInviteCardBlob(params: {
  shareUrl: string
  shareBonus: number
  registerBonus: number
  theme: 'dark' | 'light'
  lang: string
}): Promise<Blob | null> {
  const { shareUrl, shareBonus, registerBonus, theme, lang } = params
  const W = 1080
  const H = 1440
  const isPaper = theme === 'light'

  const canvas = document.createElement('canvas')
  canvas.width = W
  canvas.height = H
  const ctx = canvas.getContext('2d')
  if (!ctx) return null

  const bgTop = isPaper ? '#F8F5EC' : '#0D0E11'
  const bgBot = isPaper ? '#EFE9DB' : '#131419'
  const gold = isPaper ? '#8F6509' : '#E0B865'
  const goldSoft = isPaper ? 'rgba(143, 101, 9, 0.24)' : 'rgba(224, 184, 101, 0.24)'
  const textMain = isPaper ? '#1C1915' : '#F5F2EB'
  const textSub = isPaper ? 'rgba(28, 25, 21, 0.76)' : 'rgba(244, 240, 232, 0.80)'
  const textMuted = isPaper ? 'rgba(28, 25, 21, 0.50)' : 'rgba(230, 226, 216, 0.52)'
  const chipBg = isPaper ? 'rgba(143, 101, 9, 0.08)' : 'rgba(224, 184, 101, 0.09)'

  const grad = ctx.createLinearGradient(0, 0, 0, H)
  grad.addColorStop(0, bgTop)
  grad.addColorStop(1, bgBot)
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, W, H)

  // Subtle celestial ring
  ctx.strokeStyle = isPaper ? 'rgba(143,101,9,0.07)' : 'rgba(224,184,101,0.06)'
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.arc(W / 2, 460, 380, 0, Math.PI * 2)
  ctx.stroke()

  // Single hairline frame + corner ticks
  const m = 48
  ctx.strokeStyle = goldSoft
  ctx.lineWidth = 2
  ctx.strokeRect(m, m, W - m * 2, H - m * 2)

  ctx.strokeStyle = gold
  ctx.lineWidth = 3
  const tick = 28
  const corners: [number, number, number, number][] = [
    [m, m, 1, 1],
    [W - m, m, -1, 1],
    [W - m, H - m, -1, -1],
    [m, H - m, 1, -1],
  ]
  for (const [x, y, dx, dy] of corners) {
    ctx.beginPath()
    ctx.moveTo(x, y + dy * tick)
    ctx.lineTo(x, y)
    ctx.lineTo(x + dx * tick, y)
    ctx.stroke()
  }

  ctx.textAlign = 'center'
  ctx.fillStyle = gold
  ctx.font = '500 28px "Noto Serif TC", "Songti TC", serif'
  ctx.fillText(T(lang, '玄 機 · 友 人 邀 約', 'X U A N J I  ·  I N V I T A T I O N'), W / 2, 150)

  ctx.fillStyle = textMuted
  ctx.font = '22px sans-serif'
  ctx.fillText(formatDynamicGanzhiYear(new Date(), lang), W / 2, 198)

  ctx.fillStyle = textMain
  ctx.font = '500 58px "Noto Serif TC", "Songti TC", serif'
  ctx.fillText(T(lang, '古法智慧，現代傳承', 'Ancient Wisdom, Modern Clarity'), W / 2, 316)

  ctx.fillStyle = textSub
  ctx.font = '28px "Noto Serif TC", "Songti TC", serif'
  ctx.fillText(
    T(lang, '八字命理 · 紫微斗數 · 六爻占卜 · 奇門遁甲', 'BaZi · Zi Wei · Liu Yao · Qi Men · I Ching'),
    W / 2,
    376,
  )

  // QR Frame in center
  const qrCanvas = document.createElement('canvas')
  const qrSize = 440
  await renderQrWithXuanSeal(qrCanvas, shareUrl, theme, qrSize)

  const qrBoxPad = 28
  const qrBoxSize = qrSize + qrBoxPad * 2
  const qrBoxX = (W - qrBoxSize) / 2
  const qrBoxY = 450
  ctx.fillStyle = isPaper ? '#FAF8F3' : '#0B0C0E'
  ctx.strokeStyle = goldSoft
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.roundRect(qrBoxX, qrBoxY, qrBoxSize, qrBoxSize, 28)
  ctx.fill()
  ctx.stroke()
  ctx.drawImage(qrCanvas, qrBoxX + qrBoxPad, qrBoxY + qrBoxPad, qrSize, qrSize)

  // Reward pill
  const totalReward = registerBonus + shareBonus
  const pillW = 680
  const pillH = 110
  const pillX = (W - pillW) / 2
  const pillY = 1015
  ctx.fillStyle = chipBg
  ctx.strokeStyle = goldSoft
  ctx.lineWidth = 1.5
  ctx.beginPath()
  ctx.roundRect(pillX, pillY, pillW, pillH, 22)
  ctx.fill()
  ctx.stroke()

  ctx.fillStyle = gold
  ctx.font = '600 34px "Noto Serif TC", "Songti TC", serif'
  ctx.fillText(
    T(lang, `掃碼註冊即領 +${totalReward} 點永久機緣`, `Scan & Register for +${totalReward} Permanent Karma`),
    W / 2,
    pillY + 48,
  )
  ctx.fillStyle = textMuted
  ctx.font = '22px "Noto Serif TC", sans-serif'
  ctx.fillText(
    T(lang, `含新友註冊禮 ${registerBonus} 點 ＋ 好友雙向加贈 ${shareBonus} 點`, `${registerBonus} Welcome Gift + ${shareBonus} Referral Bonus for Both`),
    W / 2,
    pillY + 86,
  )

  // Footer
  ctx.strokeStyle = goldSoft
  ctx.lineWidth = 1.5
  ctx.beginPath()
  ctx.moveTo(100, 1230)
  ctx.lineTo(W - 100, 1230)
  ctx.stroke()

  ctx.fillStyle = gold
  ctx.font = '500 30px "Noto Serif TC", "Songti TC", serif'
  ctx.fillText('中華占卜 · chinese-divination.com', W / 2, 1300)
  ctx.fillStyle = textMuted
  ctx.font = '22px sans-serif'
  ctx.fillText(T(lang, '掃描上方二維碼開啟您的專屬命盤推演', 'Scan the QR code above to cast your chart'), W / 2, 1344)

  return new Promise<Blob | null>((resolve) => {
    canvas.toBlob((b) => resolve(b), 'image/png')
  })
}
