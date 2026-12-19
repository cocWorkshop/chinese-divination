'use client'

import { usePathname } from 'next/navigation'
import { useMasterChat } from '@/components/master/MasterChatContext'
import { useLang } from '@/components/LanguageContext'
import { T } from '@/lib/i18n'

export interface FooterProps {
  /** When true, renders inline inside a dedicated page section (e.g. Home Page 3) instead of the global layout slot. */
  inline?: boolean
}

export default function Footer({ inline = false }: FooterProps = {}) {
  const { lang } = useLang()
  const pathname = usePathname()
  const { shape } = useMasterChat()

  // On '/', Footer is rendered inline at the bottom of Page 3 (#section-master) so no extra scroll height is added below Page 3.
  if (!inline && pathname === '/') return null

  // On /divination while collapsed, MasterEntryCard anchors the bottom of the centered hub;
  // when Master Xuanji is expanded into the right panel, MasterEntryCard hides and Footer renders cleanly at the bottom of the left pane.
  if (!inline && pathname === '/divination' && shape !== 'expanded') return null

  return (
    <footer
      className="relative z-10 shrink-0 w-full py-5 px-4 text-center text-xs border-t border-gold/10 transition-all duration-300 ease-out"
      style={{ color: 'var(--text-muted)' }}
    >
      <p className="text-[11px] max-w-xl mx-auto leading-relaxed mb-2 opacity-80">
        {T(
          lang,
          '內容僅供文化研習與個人參考，不構成醫療、法律或財務建議。',
          'For cultural & personal reference only — not medical, legal, or financial advice.',
        )}
      </p>
      <div className="flex items-center justify-center gap-2">
        <a href="/privacy" className="hover:text-gold transition-colors" style={{ color: 'var(--text-muted)' }}>
          {T(lang, '隱私政策', 'Privacy Policy')}
        </a>
        <span className="opacity-40">·</span>
        <a href="/terms" className="hover:text-gold transition-colors" style={{ color: 'var(--text-muted)' }}>
          {T(lang, '用戶協議', 'Terms of Service')}
        </a>
        <span className="opacity-40">·</span>
        <span>© {new Date().getFullYear()} {T(lang, '中華占卜', 'Chinese Divination')}</span>
      </div>
    </footer>
  )
}
