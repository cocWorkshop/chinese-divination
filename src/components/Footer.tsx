'use client'

import { usePathname } from 'next/navigation'
import { useMasterChat } from '@/components/master/MasterChatContext'
import { useLang } from '@/components/LanguageContext'
import { T } from '@/lib/i18n'

export default function Footer() {
  const { lang } = useLang()
  const pathname = usePathname()
  const { shape } = useMasterChat()

  // On /divination, MasterEntryCard is fixed to the bottom of the viewport; suppress Footer to prevent unwanted scrollbars
  if (pathname === '/divination') return null

  const isWorkspace = pathname?.startsWith('/divination') || pathname?.startsWith('/reading')
  const isExpandedDesktop = isWorkspace && shape === 'expanded'

  return (
    <footer
      className={`relative z-10 py-6 px-4 text-center text-xs border-t border-gold/10 transition-all duration-300 ease-out ${
        isExpandedDesktop ? 'lg:hidden lg:mr-[440px] xl:mr-[480px] 2xl:mr-[520px]' : ''
      }`}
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
        <span>© {new Date().getFullYear()} {T(lang, '玄機 XuanJi', 'XuanJi')}</span>
      </div>
    </footer>
  )
}
