'use client'

import type { ReactNode } from 'react'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { useLang } from '../LanguageContext'
import { T } from '@/lib/i18n'

export interface EditorialMatrixItem {
  key: string
  icon?: ReactNode
  title: ReactNode
  subtitle?: ReactNode
  /** Standard markdown prose string. */
  content?: string | null
  /** Optional custom structured body (used e.g. for I Ching changing lines list). */
  node?: ReactNode
}

/**
 * Plan A — Two-Column Editorial Matrix (雙欄分宮矩陣).
 *
 * Replaces loose full-width collapsible drawers for reading dimension prose
 * (e.g. 性格/事業/婚姻/財運/健康/六親) with a compact, hairline-divided
 * two-column ledger. Zero nested boxes, zero repetitive collapse chevrons.
 * Automatically spans the final item full-width when the visible count is odd
 * so there is never an awkward empty half-row.
 */
export default function EditorialSectionMatrix({
  items,
  streaming = false,
  className = '',
}: {
  items: EditorialMatrixItem[]
  streaming?: boolean
  className?: string
}) {
  const { lang } = useLang()

  const visibleItems = items.filter((item) => {
    if (item.node != null) return true
    if (typeof item.content === 'string' && item.content.trim().length > 0) return true
    return streaming
  })

  if (visibleItems.length === 0) return null

  const isOddCount = visibleItems.length % 2 === 1

  return (
    <div className={`grid grid-cols-1 md:grid-cols-2 ${className}`}>
      {visibleItems.map((item, idx) => {
        const hasText = typeof item.content === 'string' && item.content.trim().length > 0
        const hasBody = item.node != null || hasText
        const isWaiting = streaming && !hasBody
        const isFullSpan = isOddCount && idx === visibleItems.length - 1
        const colClass = isFullSpan
          ? 'md:col-span-2'
          : idx % 2 === 0
          ? 'md:border-r md:border-gold/15 md:pr-6'
          : 'md:pl-6'

        return (
          <article
            key={item.key}
            className={`py-4 border-t border-gold/15 min-w-0 ${colClass}`}
          >
            <div className="flex items-center gap-2 mb-1">
              {item.icon != null && (
                <span className="text-gold flex-shrink-0" aria-hidden="true">
                  {item.icon}
                </span>
              )}
              <h3 className="font-serif text-[15px] font-medium text-[var(--text-primary)] leading-snug">
                {item.title}
              </h3>
              {isWaiting && (
                <span className="inline-flex gap-0.5 ml-1" aria-hidden="true">
                  <span className="w-1.5 h-1.5 rounded-full bg-gold/60 animate-pulse" />
                  <span className="w-1.5 h-1.5 rounded-full bg-gold/60 animate-pulse [animation-delay:200ms]" />
                  <span className="w-1.5 h-1.5 rounded-full bg-gold/60 animate-pulse [animation-delay:400ms]" />
                </span>
              )}
            </div>

            {item.subtitle != null && item.subtitle !== '' && (
              <div className="text-xs text-gold mb-1.5 leading-snug">
                {item.subtitle}
              </div>
            )}

            <div
              className={`text-[var(--text-secondary)] text-[14px] leading-[1.72] ziwei-markdown [&>p:last-child]:mb-0 break-words transition-all duration-500 ${
                isWaiting ? 'blur-[5px] opacity-55 select-none' : ''
              }`}
            >
              {item.node != null ? (
                item.node
              ) : hasText ? (
                <ReactMarkdown remarkPlugins={[remarkGfm]}>{item.content!}</ReactMarkdown>
              ) : (
                <p className="text-[var(--text-muted)] text-xs leading-relaxed">
                  {T(lang, '推演撰寫中…', 'Composing…')}
                </p>
              )}
            </div>
          </article>
        )
      })}
    </div>
  )
}
