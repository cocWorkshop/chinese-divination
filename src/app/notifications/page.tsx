'use client'

import { useState, useEffect } from 'react'
import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { useLang } from '@/components/LanguageContext'
import { catchAndReport } from '@/lib/errorReporter'
import { T } from '@/lib/i18n'
import BackButton from '@/components/BackButton'
import MysticalLoader from '@/components/MysticalLoader'

interface Notification {
  id: string
  title: string
  titleEn: string
  content: string
  contentEn: string
  type: string
  createdAt: string
  read: boolean
}

const TYPE_LABELS: Record<string, { label: string; labelEn: string }> = {
  info: { label: '公告', labelEn: 'Notice' },
  warning: { label: '提醒', labelEn: 'Alert' },
  update: { label: '更新', labelEn: 'Update' },
  promo: { label: '活動', labelEn: 'Event' },
}

function formatDate(date: string, lang: string): string {
  return new Date(date).toLocaleDateString(T(lang, 'zh-TW', 'en-US'), {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  })
}

export default function NotificationsPage() {
  const { status } = useSession()
  const router = useRouter()
  const { lang } = useLang()
  const [notifications, setNotifications] = useState<Notification[]>([])
  const [loading, setLoading] = useState(true)
  const [expandedId, setExpandedId] = useState<string | null>(null)

  useEffect(() => {
    if (status === 'unauthenticated') { router.push('/login'); return }
    if (status !== 'authenticated') return

    fetch('/api/notifications')
      .then(r => r.json())
      .then(data => {
        if (Array.isArray(data)) {
          data.sort((a: Notification, b: Notification) => {
            if (a.read !== b.read) return a.read ? 1 : -1
            return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
          })
          setNotifications(data)
        }
      })
      .catch(catchAndReport('/api/notifications'))
      .finally(() => setLoading(false))
  }, [status, router])

  const handleExpand = async (id: string) => {
    const isOpening = expandedId !== id
    setExpandedId(isOpening ? id : null)

    if (isOpening) {
      const n = notifications.find(x => x.id === id)
      if (n && !n.read) {
        fetch(`/api/notifications/${id}/read`, { method: 'POST' })
          .then(() => {
            setNotifications(prev =>
              prev.map(x => x.id === id ? { ...x, read: true } : x)
            )
          })
          .catch(catchAndReport('/api/notifications/read'))
      }
    }
  }

  if (status === 'loading' || loading) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <MysticalLoader lang={lang} variant="page" />
      </div>
    )
  }

  return (
    <div className="flex-1 py-6 sm:py-9 px-4">
      <div className="max-w-3xl mx-auto space-y-5">
        {/* Unified Top-Left Minimal Back + Title Header */}
        <header className="flex flex-wrap items-center gap-3">
          <BackButton fallbackHref="/dashboard" />
          <span className="h-4 w-px bg-gold/25 shrink-0" aria-hidden="true" />
          <h1 className="text-xl sm:text-2xl font-serif text-gold font-medium tracking-wide">
            {T(lang, '通知中心', 'Notifications')}
          </h1>
        </header>

        {notifications.length === 0 ? (
          <div className="oriental-sanctuary-card py-12 px-6 text-center space-y-3">
            <p className="text-foreground/60 font-serif text-sm">
              {T(lang, '暫無通知', 'No notifications yet')}
            </p>
            <div>
              <Link
                href="/divination"
                className="inline-flex items-center gap-1 text-xs font-serif text-gold hover:underline underline-offset-4"
              >
                <span>{T(lang, '前往占卜大廳 →', 'Go to Divination →')}</span>
              </Link>
            </div>
          </div>
        ) : (
          <div className="oriental-sanctuary-card divide-y divide-gold/15 overflow-hidden">
            {notifications.map(n => {
              const typeMeta = TYPE_LABELS[n.type] || TYPE_LABELS.info
              const isExpanded = expandedId === n.id

              return (
                <div
                  key={n.id}
                  role="button"
                  tabIndex={0}
                  aria-expanded={isExpanded}
                  className="px-5 py-4 transition-colors hover:bg-gold/5 cursor-pointer focus:outline-none focus-visible:ring-1 focus-visible:ring-inset focus-visible:ring-gold/60"
                  onClick={() => handleExpand(n.id)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault()
                      handleExpand(n.id)
                    }
                  }}
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        {!n.read && (
                          <span className="w-1.5 h-1.5 rounded-full bg-gold shrink-0" aria-label={T(lang, '未讀', 'Unread')} />
                        )}
                        <span
                          className={`text-[11px] font-serif px-2 py-0.5 rounded-full ${
                            !n.read
                              ? 'bg-gold/10 text-gold border border-gold/25'
                              : 'bg-foreground/5 text-foreground/55'
                          }`}
                        >
                          {T(lang, typeMeta.label, typeMeta.labelEn)}
                        </span>
                        <h3
                          className={`text-sm font-serif truncate ${
                            n.read ? 'text-foreground/75' : 'text-foreground font-medium'
                          }`}
                        >
                          {T(lang, n.title, n.titleEn)}
                        </h3>
                      </div>

                      {isExpanded && (
                        <p className="mt-3 pt-3 border-t border-gold/10 text-xs sm:text-sm text-foreground/75 whitespace-pre-wrap leading-relaxed">
                          {T(lang, n.content, n.contentEn)}
                        </p>
                      )}
                    </div>

                    <div className="flex items-center gap-2 shrink-0 pt-0.5">
                      <span className="text-xs font-mono tabular-nums text-foreground/45">
                        {formatDate(n.createdAt, lang)}
                      </span>
                      <svg
                        className={`w-3.5 h-3.5 text-foreground/45 transition-transform ${isExpanded ? 'rotate-180' : ''}`}
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                        aria-hidden="true"
                      >
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M19 9l-7 7-7-7" />
                      </svg>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
