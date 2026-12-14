'use client'

import { T } from '@/lib/i18n'
import { CopyIcon } from '@/components/DivinationIcons'

export interface DirectShareAction {
  id: 'native' | 'line' | 'whatsapp' | 'telegram' | 'x'
  labelZh: string
  labelEn: string
  onClick: () => void
  disabled?: boolean
}

export interface CopyShareAction {
  id: 'wechat' | 'instagram' | 'tiktok'
  labelZh: string
  labelEn: string
  tagZh?: string
  tagEn?: string
  onClick: () => void
}

interface ShareChannelPillsProps {
  lang: string
  directActions: DirectShareAction[]
  copyActions?: CopyShareAction[]
  directTitleZh?: string
  directTitleEn?: string
  copyTitleZh?: string
  copyTitleEn?: string
}

/**
 * Unified Modern Oriental Sanctuary channel pills shared between
 * Share-to-Earn (`/share/[code]`) and Divination Result Sharing (`FatePosterModal`).
 */
export default function ShareChannelPills({
  lang,
  directActions,
  copyActions = [],
  directTitleZh = '一鍵直發',
  directTitleEn = 'Direct Share',
  copyTitleZh = '複製配圖文案',
  copyTitleEn = 'Copy Platform Caption',
}: ShareChannelPillsProps) {
  return (
    <div className="space-y-3.5">
      {directActions.length > 0 && (
        <div className="space-y-2">
          <div className="text-[11px] text-[var(--text-muted)] font-serif tracking-wide">
            {T(lang, directTitleZh, directTitleEn)}
          </div>
          <div className="flex flex-wrap gap-2">
            {directActions.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={item.onClick}
                disabled={item.disabled}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-gold/20 bg-transparent hover:border-gold/45 hover:bg-gold/10 text-xs font-serif text-[var(--text-secondary)] hover:text-gold transition-all cursor-pointer disabled:opacity-45 focus:outline-none focus-visible:ring-2 focus-visible:ring-gold/60"
              >
                <span>{T(lang, item.labelZh, item.labelEn)}</span>
                {item.id !== 'native' && (
                  <span className="text-[11px] opacity-60" aria-hidden="true">→</span>
                )}
              </button>
            ))}
          </div>
        </div>
      )}

      {copyActions.length > 0 && (
        <div className="space-y-2">
          <div className="text-[11px] text-[var(--text-muted)] font-serif tracking-wide">
            {T(lang, copyTitleZh, copyTitleEn)}
          </div>
          <div className="flex flex-wrap gap-2">
            {copyActions.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={item.onClick}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-gold/20 bg-transparent hover:border-gold/45 hover:bg-gold/10 text-xs font-serif text-[var(--text-secondary)] hover:text-gold transition-all cursor-pointer group focus:outline-none focus-visible:ring-2 focus-visible:ring-gold/60"
              >
                <span>{T(lang, item.labelZh, item.labelEn)}</span>
                {(item.tagZh || item.tagEn) && (
                  <span className="text-[10.5px] text-[var(--text-muted)] group-hover:text-gold/80">
                    {T(lang, item.tagZh || '', item.tagEn || '')}
                  </span>
                )}
                <CopyIcon size={11} className="opacity-65 group-hover:opacity-100" />
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
