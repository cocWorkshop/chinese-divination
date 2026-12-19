'use client'

import { useState, useEffect, useRef, useCallback } from 'react'
import { useSession } from 'next-auth/react'
import Link from 'next/link'
import toast from 'react-hot-toast'
import { useLang } from '@/components/LanguageContext'
import { useTheme } from '@/components/ThemeProvider'
import ShareChannelPills, { type DirectShareAction } from '@/components/share/ShareChannelPills'
import { catchAndReport } from '@/lib/errorReporter'
import { CopyIcon, CheckSealIcon, ScrollIcon } from '@/components/DivinationIcons'
import { T } from '@/lib/i18n'
import {
  buildLineShareUrl,
  buildWhatsAppShareUrl,
  buildTelegramShareUrl,
  buildXShareUrl,
  generateInviteCopy,
  canWebShare,
  triggerNativeShare,
} from '@/lib/share/socialShare'
import { renderQrWithXuanSeal, renderInviteCardBlob } from '@/lib/share/qrCanvas'

export interface ShareStats {
  invitedCount: number
  totalCreditsEarned: number
  shareBonus: number
  registerBonus: number
  activeCode: string | null
  codeStatus: 'active' | 'used' | 'unknown'
}

interface ShareEarnSectionProps {
  /** Optional explicit share code (e.g. when viewing /share/[code]). If omitted, automatically loads/creates the user's active share code. */
  initialCode?: string
  /** Optional callback when a fresh code is selected or generated (e.g. to update /share/[code] route). */
  onCodeChange?: (nextCode: string) => void
  /** Optional section heading level ('h1' on standalone /share page, 'h2' when embedded inside Karma Shop). */
  headingAs?: 'h1' | 'h2'
}

async function copyTextSafe(text: string): Promise<boolean> {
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

function mapShareError(
  data: { code?: string; error?: string },
  lang: string,
): string {
  return data.code === 'TOO_MANY_ACTIVE_LINKS' || data.error?.includes('Too many active share links')
    ? T(lang, '已有過多有效分享連結，請先分享現有連結', 'Too many active share links. Please share your existing links first.')
    : data.code === 'RATE_LIMITED' || data.error?.includes('Too many requests')
      ? T(lang, '操作過於頻繁，請稍候再試', 'Too many requests. Please try again later.')
      : data.code === 'UNAUTHORIZED' || data.error === 'Unauthorized'
        ? T(lang, '請先登入', 'Please log in first')
        : T(lang, '操作失敗，請稍候再試', data.error || 'Failed, please try again later')
}

export default function ShareEarnSection({
  initialCode,
  onCodeChange,
  headingAs = 'h2',
}: ShareEarnSectionProps) {
  const { data: session } = useSession()
  const { lang } = useLang()
  const { theme } = useTheme()
  const canvasRef = useRef<HTMLCanvasElement>(null)

  const [code, setCode] = useState<string>(initialCode || '')
  const [loadingCode, setLoadingCode] = useState<boolean>(!initialCode)
  const [copied, setCopied] = useState(false)
  const [regenerating, setRegenerating] = useState(false)
  const [downloadingCard, setDownloadingCard] = useState(false)
  const [hasNativeShare, setHasNativeShare] = useState(false)
  const [stats, setStats] = useState<ShareStats | null>(null)
  const [bonusCredits, setBonusCredits] = useState(3)
  const [registerBonus, setRegisterBonus] = useState(6)

  useEffect(() => {
    if (initialCode) {
      setCode(initialCode)
      setLoadingCode(false)
    }
  }, [initialCode])

  useEffect(() => {
    setHasNativeShare(canWebShare())
  }, [])

  // Fetch public bonus config (covers both logged-out guest teaser and initial values)
  useEffect(() => {
    fetch('/api/share/bonus')
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!data) return
        if (typeof data.shareBonus === 'number') setBonusCredits(data.shareBonus)
        else if (typeof data.divination === 'number') setBonusCredits(data.divination)
        if (typeof data.registerBonus === 'number') setRegisterBonus(data.registerBonus)
      })
      .catch(catchAndReport('/api/share/bonus'))
  }, [])

  // Load real referral stats and auto-provision an active code when embedded without initialCode
  useEffect(() => {
    if (!session) return
    let cancelled = false

    const load = async () => {
      try {
        const query = initialCode ? `?code=${encodeURIComponent(initialCode)}` : ''
        const res = await fetch(`/api/share${query}`)
        if (!res.ok) return
        const data: ShareStats = await res.json()
        if (cancelled) return

        setStats(data)
        setBonusCredits(data.shareBonus)
        setRegisterBonus(data.registerBonus)

        if (!initialCode) {
          if (data.activeCode) {
            setCode(data.activeCode)
            setLoadingCode(false)
          } else {
            // Auto-create an initial active code for users opening Karma Shop for the first time
            const createRes = await fetch('/api/share', { method: 'POST' })
            const createData = await createRes.json().catch(() => null)
            if (!cancelled && createRes.ok && createData?.code) {
              setCode(createData.code)
              setStats((prev) =>
                prev ? { ...prev, activeCode: createData.code, codeStatus: 'active' } : prev,
              )
            }
            if (!cancelled) setLoadingCode(false)
          }
        }
      } catch (err) {
        catchAndReport('/api/share')(err)
        if (!cancelled) setLoadingCode(false)
      }
    }

    void load()
    return () => {
      cancelled = true
    }
  }, [session, initialCode])

  const shareUrl =
    code && typeof window !== 'undefined'
      ? `${window.location.origin}/share/${code}`
      : code
        ? `/share/${code}`
        : ''

  // Render crisp pure-Canvas QR code with modern serif 「玄」 center seal (locked to 176px display size)
  useEffect(() => {
    if (!canvasRef.current || !shareUrl || !session) return
    const effectiveTheme = theme === 'light' ? 'light' : 'dark'
    renderQrWithXuanSeal(canvasRef.current, shareUrl, effectiveTheme, 352, 176).catch(() => {})
  }, [shareUrl, session, theme])

  const effectiveShareBonus = stats?.shareBonus ?? bonusCredits
  const effectiveRegisterBonus = stats?.registerBonus ?? registerBonus
  const combinedReward = effectiveRegisterBonus + effectiveShareBonus

  const copyLink = useCallback(async () => {
    if (!shareUrl) return
    const ok = await copyTextSafe(shareUrl)
    if (ok) {
      setCopied(true)
      toast.success(T(lang, '已複製專屬邀請連結！', 'Invite link copied!'))
      setTimeout(() => setCopied(false), 2000)
    } else {
      toast.error(T(lang, '複製失敗，請手動複製', 'Copy failed'))
    }
  }, [shareUrl, lang])

  const handleCopyInviteCopy = useCallback(async () => {
    if (!shareUrl) return
    const text = generateInviteCopy({
      shareUrl,
      shareBonus: effectiveShareBonus,
      registerBonus: effectiveRegisterBonus,
      lang,
    })
    const ok = await copyTextSafe(text)
    if (ok) {
      toast.success(T(lang, '已複製微信邀請文案與連結！', 'Invite caption & link copied!'))
    } else {
      toast.error(T(lang, '複製失敗，請手動複製', 'Copy failed'))
    }
  }, [shareUrl, effectiveShareBonus, effectiveRegisterBonus, lang])

  const handleDownloadInviteCard = useCallback(async () => {
    if (!shareUrl || downloadingCard) return
    setDownloadingCard(true)
    try {
      const effectiveTheme = theme === 'light' ? 'light' : 'dark'
      const blob = await renderInviteCardBlob({
        shareUrl,
        shareBonus: effectiveShareBonus,
        registerBonus: effectiveRegisterBonus,
        theme: effectiveTheme,
        lang,
      })
      if (!blob) throw new Error('Card render failed')
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `xuanji-invite-${String(code || 'card').slice(0, 6)}.png`
      a.click()
      URL.revokeObjectURL(url)
      toast.success(T(lang, '已下載中華占卜邀請卡！', 'Invite card downloaded!'))
    } catch {
      toast.error(T(lang, '邀請卡生成失敗，請重試', 'Failed to generate invite card'))
    } finally {
      setDownloadingCard(false)
    }
  }, [shareUrl, downloadingCard, theme, effectiveShareBonus, effectiveRegisterBonus, lang, code])

  const handleNativeShare = useCallback(async () => {
    if (!shareUrl) return
    const ok = await triggerNativeShare({
      title: T(lang, '中華占卜 · 好友邀約', 'Chinese Divination · Personal Invitation'),
      text: generateInviteCopy({
        shareUrl,
        shareBonus: effectiveShareBonus,
        registerBonus: effectiveRegisterBonus,
        lang,
      }),
      url: shareUrl,
    })
    if (ok) {
      toast.success(T(lang, '分享成功！', 'Shared successfully!'))
    }
  }, [lang, shareUrl, effectiveShareBonus, effectiveRegisterBonus])

  const handleRegenerate = async () => {
    if (!session || regenerating) return
    setRegenerating(true)
    try {
      const res = await fetch('/api/share', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ forceNew: true }),
      })
      const data = await res.json()
      if (res.ok && data.code) {
        toast.success(T(lang, '已生成全新邀請連結', 'New invite link generated'))
        setCode(data.code)
        setStats((prev) =>
          prev ? { ...prev, activeCode: data.code, codeStatus: 'active' } : prev,
        )
        onCodeChange?.(data.code)
      } else {
        toast.error(mapShareError(data, lang))
      }
    } catch {
      toast.error(T(lang, '網絡錯誤', 'Network error'))
    } finally {
      setRegenerating(false)
    }
  }

  // Guest teaser when embedded on /subscribe for signed-out visitors
  if (!session) {
    return (
      <section
        aria-label={T(lang, '分享賺機緣', 'Share & Earn Karma')}
        className="oriental-sanctuary-card overflow-hidden p-5 sm:p-6 flex flex-wrap items-center justify-between gap-4"
      >
        <div className="space-y-1">
          <h2 className="text-lg font-serif font-medium text-gold tracking-wide">
            {T(lang, '分享賺機緣', 'Share & Earn Karma')}
          </h2>
          <p className="text-xs sm:text-sm text-[var(--text-secondary)] font-serif">
            {T(
              lang,
              `邀請好友註冊或分享占卜籤卡，雙方各獲 +${effectiveShareBonus} 永久機緣（新友另享註冊禮 +${effectiveRegisterBonus} 點）`,
              `Invite friends or share reading cards — earn +${effectiveShareBonus} permanent Karma each when they register`,
            )}
          </p>
        </div>
        <Link
          href="/login?callbackUrl=/subscribe"
          className="px-4 py-2 rounded-xl text-xs sm:text-sm font-serif border border-gold/30 text-gold hover:bg-gold/10 transition-colors shrink-0"
        >
          {T(lang, '登入獲取專屬邀請碼', 'Sign In for Invite Link')}
        </Link>
      </section>
    )
  }

  const inviteTitle = T(lang, '中華占卜 · 邀請您體驗東方命理', 'Chinese Divination · Classical Chinese Metaphysics')
  const inviteMotto = T(
    lang,
    `透過邀請連結註冊即享 +${combinedReward} 點永久機緣`,
    `Register via invite for +${combinedReward} permanent Karma`,
  )

  const directActions: DirectShareAction[] = [
    ...(hasNativeShare
      ? [
          {
            id: 'native' as const,
            labelZh: '系統分享',
            labelEn: 'Share',
            disabled: !shareUrl,
            onClick: () => {
              void handleNativeShare()
            },
          },
        ]
      : []),
    {
      id: 'line',
      labelZh: 'Line',
      labelEn: 'Line',
      disabled: !shareUrl,
      onClick: () =>
        shareUrl &&
        window.open(
          buildLineShareUrl({ title: inviteTitle, motto: inviteMotto, url: shareUrl }),
          '_blank',
          'noopener,noreferrer',
        ),
    },
    {
      id: 'whatsapp',
      labelZh: 'WhatsApp',
      labelEn: 'WhatsApp',
      disabled: !shareUrl,
      onClick: () =>
        shareUrl &&
        window.open(
          buildWhatsAppShareUrl({ title: inviteTitle, motto: inviteMotto, url: shareUrl }),
          '_blank',
          'noopener,noreferrer',
        ),
    },
    {
      id: 'telegram',
      labelZh: 'Telegram',
      labelEn: 'Telegram',
      disabled: !shareUrl,
      onClick: () =>
        shareUrl &&
        window.open(
          buildTelegramShareUrl({ title: inviteTitle, motto: inviteMotto, url: shareUrl }),
          '_blank',
          'noopener,noreferrer',
        ),
    },
    {
      id: 'x',
      labelZh: 'X',
      labelEn: 'X',
      disabled: !shareUrl,
      onClick: () =>
        shareUrl &&
        window.open(
          buildXShareUrl({ title: inviteTitle, motto: inviteMotto, url: shareUrl, hashtags: ['ChineseDivination'] }),
          '_blank',
          'noopener,noreferrer',
        ),
    },
  ]

  const isCodeUsed = Boolean(initialCode && stats?.codeStatus === 'used')
  const HeadingTag = headingAs

  return (
    <section
      id="share-earn"
      aria-label={T(lang, '分享賺機緣', 'Share & Earn Karma')}
      className="oriental-sanctuary-card overflow-hidden divide-y divide-gold/15"
    >
      {/* Row 1: Header + Real Referral Performance Stats */}
      <div className="p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <HeadingTag className="text-lg sm:text-xl font-serif font-medium text-gold tracking-wide">
              {T(lang, '分享賺機緣', 'Share & Earn Karma')}
            </HeadingTag>
            <p className="text-xs sm:text-sm text-[var(--text-secondary)] mt-1 leading-relaxed">
              {T(
                lang,
                `好友透過您的連結或占卜籤卡註冊，雙方立即獲得 +${effectiveShareBonus} 永久機緣`,
                `When a friend registers via your link or reading card, you both earn +${effectiveShareBonus} permanent Karma`,
              )}
            </p>
          </div>
          {stats && (
            <span
              className={`inline-flex items-center gap-1.5 text-[11px] px-2.5 py-1 rounded-full shrink-0 font-serif ${
                isCodeUsed
                  ? 'bg-amber-500/10 text-amber-700 dark:text-amber-300'
                  : 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400'
              }`}
            >
              <span className="w-1.5 h-1.5 rounded-full bg-current" />
              <span>
                {isCodeUsed
                  ? T(lang, '此連結已被領用', 'Link Claimed')
                  : T(lang, '當前連結有效', 'Active Link')}
              </span>
            </span>
          )}
        </div>

        {isCodeUsed && (
          <div className="px-3.5 py-2.5 rounded-xl bg-amber-500/10 border border-amber-500/25 flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="text-amber-800 dark:text-amber-200 font-serif">
              {T(
                lang,
                '這組邀請碼已被好友成功領取，請切換至新邀請碼以繼續賺取機緣。',
                'This invite code has already been claimed. Switch to a fresh link to keep earning.',
              )}
            </span>
            <button
              type="button"
              onClick={() => {
                if (stats?.activeCode && stats.activeCode !== code) {
                  setCode(stats.activeCode)
                  onCodeChange?.(stats.activeCode)
                } else {
                  void handleRegenerate()
                }
              }}
              className="font-serif font-medium text-gold hover:underline underline-offset-4 cursor-pointer"
            >
              {T(lang, '前往最新連結 →', 'Use Fresh Link →')}
            </button>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          <div className="px-3.5 py-3 rounded-xl bg-gold/5 border border-gold/15">
            <div className="text-[11px] text-[var(--text-muted)] font-serif">
              {T(lang, '已邀好友', 'Friends Invited')}
            </div>
            <div className="text-xl font-serif font-medium text-gold mt-0.5 tabular-nums">
              {stats ? stats.invitedCount : '—'}
              <span className="text-xs font-normal text-[var(--text-muted)] ml-1">
                {T(lang, '位', '')}
              </span>
            </div>
          </div>

          <div className="px-3.5 py-3 rounded-xl bg-gold/5 border border-gold/15">
            <div className="text-[11px] text-[var(--text-muted)] font-serif">
              {T(lang, '累計賺得機緣', 'Karma Earned')}
            </div>
            <div className="text-xl font-serif font-medium text-gold mt-0.5 tabular-nums">
              {stats ? `+${stats.totalCreditsEarned}` : '—'}
              <span className="text-xs font-normal text-[var(--text-muted)] ml-1">
                {T(lang, '點', 'pts')}
              </span>
            </div>
            <div className="text-[10.5px] text-[var(--text-muted)] mt-0.5">
              {T(lang, '同步計入術數修為 XP', 'Counts toward Cultivation XP')}
            </div>
          </div>

          <div className="px-3.5 py-3 rounded-xl bg-gold/5 border border-gold/15">
            <div className="text-[11px] text-[var(--text-muted)] font-serif">
              {T(lang, '單次邀請獎勵', 'Reward Per Invite')}
            </div>
            <div className="text-xl font-serif font-medium text-gold mt-0.5 tabular-nums">
              +{effectiveShareBonus}
              <span className="text-xs font-normal text-[var(--text-muted)] ml-1">
                {T(lang, '點', 'pts')}
              </span>
            </div>
            <div className="text-[10.5px] text-[var(--text-muted)] mt-0.5">
              {T(
                lang,
                `新友另享註冊禮 +${effectiveRegisterBonus} 點`,
                `Friend also gets +${effectiveRegisterBonus} welcome`,
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Row 2: QR Code (Pure Canvas 玄 Seal) + URL + Actions + Unified Channels */}
      <div className="p-5 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-start gap-5 sm:gap-6">
          <div className="mx-auto sm:mx-0 w-[204px] shrink-0 p-3.5 rounded-2xl border border-gold/25 bg-[var(--bg-primary)] flex flex-col items-center gap-2 overflow-hidden">
            {loadingCode ? (
              <div className="w-[176px] h-[176px] rounded-lg bg-gold/5 animate-pulse flex items-center justify-center text-xs font-serif text-[var(--text-muted)]">
                {T(lang, '載入邀請碼…', 'Loading QR…')}
              </div>
            ) : (
              <canvas
                ref={canvasRef}
                width={352}
                height={352}
                className="block w-[176px] h-[176px] max-w-full rounded-lg shrink-0"
                aria-label={T(lang, '專屬邀請二維碼', 'Personal referral QR code')}
              />
            )}
            <span className="text-[11px] text-[var(--text-muted)] font-serif text-center">
              {T(lang, '掃碼即享雙方永久機緣', 'Scan for bilateral Karma')}
            </span>
          </div>

          <div className="flex-1 min-w-0 space-y-4">
            <div>
              <div className="text-[11px] text-[var(--text-muted)] font-serif mb-1.5">
                {T(
                  lang,
                  '專屬邀請連結（一碼一用，被領取後自動換新）',
                  'Personal invite link (single-use; refreshes automatically after claim)',
                )}
              </div>
              <div className="flex items-center gap-2">
                <code className="flex-1 min-w-0 px-3 py-2 rounded-xl border border-gold/20 bg-[var(--bg-primary)] text-xs text-[var(--text-secondary)] truncate">
                  {shareUrl || T(lang, '生成專屬連結中…', 'Generating link…')}
                </code>
                <button
                  type="button"
                  onClick={handleRegenerate}
                  disabled={regenerating || loadingCode}
                  className="w-9 h-9 rounded-xl border border-gold/20 hover:border-gold/45 hover:bg-gold/10 text-[var(--text-muted)] hover:text-gold transition-colors inline-flex items-center justify-center shrink-0 cursor-pointer disabled:opacity-45"
                  title={T(lang, '換一組全新邀請碼', 'Generate a fresh invite code')}
                  aria-label={T(lang, '換一組全新邀請碼', 'Generate a fresh invite code')}
                >
                  <svg
                    width="15"
                    height="15"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className={regenerating ? 'animate-spin' : ''}
                  >
                    <path d="M21 12a9 9 0 1 1-2.64-6.36" />
                    <path d="M21 3v6h-6" />
                  </svg>
                </button>
              </div>
            </div>

            <div className="flex flex-wrap gap-2.5">
              <button
                type="button"
                onClick={() => {
                  void copyLink()
                }}
                disabled={!shareUrl}
                className="px-4 py-2.5 rounded-xl text-xs sm:text-sm font-serif font-medium bg-[#261a0b] text-[#faf8f0] dark:bg-gold dark:text-[#191205] hover:opacity-90 transition-opacity inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-45"
              >
                {copied ? <CheckSealIcon size={15} /> : <CopyIcon size={15} />}
                <span>
                  {copied
                    ? T(lang, '已複製連結', 'Copied')
                    : T(lang, '複製邀請連結', 'Copy Invite Link')}
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  void handleDownloadInviteCard()
                }}
                disabled={!shareUrl || downloadingCard}
                className="px-4 py-2.5 rounded-xl text-xs sm:text-sm font-serif border border-gold/25 text-[var(--text-primary)] hover:border-gold hover:text-gold hover:bg-gold/5 transition-colors inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-45"
              >
                <ScrollIcon size={14} />
                <span>
                  {downloadingCard
                    ? T(lang, '繪製中…', 'Rendering…')
                    : T(lang, '下載邀請卡', 'Download Card')}
                </span>
              </button>
            </div>

            <ShareChannelPills
              lang={lang}
              directActions={directActions}
              directTitleZh="快速分享至"
              directTitleEn="Share via"
              copyActions={[
                {
                  id: 'wechat',
                  labelZh: '微信',
                  labelEn: 'WeChat',
                  tagZh: '複製邀請文案',
                  tagEn: 'Copy invite',
                  onClick: () => {
                    void handleCopyInviteCopy()
                  },
                },
              ]}
              copyTitleZh="文字邀請"
              copyTitleEn="Copy Caption"
            />
          </div>
        </div>
      </div>

      {/* Row 3: Cross-link synergy to Divination Result Share */}
      <div className="px-5 sm:px-6 py-4 flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className="text-[var(--text-secondary)] font-serif">
          {T(
            lang,
            `✦ 分享您的占卜結果籤卡，好友查閱後註冊同樣為雙方計入 +${effectiveShareBonus} 機緣`,
            `✦ Sharing any divination result card also credits +${effectiveShareBonus} Karma for both when a friend registers`,
          )}
        </span>
        <Link
          href="/dashboard"
          className="text-gold hover:underline underline-offset-4 font-serif shrink-0"
        >
          {T(lang, '前往占卜歷史分享 →', 'Share a Reading →')}
        </Link>
      </div>
    </section>
  )
}
