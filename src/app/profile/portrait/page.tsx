'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useLang } from '@/components/LanguageContext'
import MysticalLoader from '@/components/MysticalLoader'

/**
 * /profile/portrait — Consolidated into /profile?tab=account (Master Memory section).
 * Kept as a client redirect so legacy bookmarks and deep links never 404.
 */
export default function PortraitRedirectPage() {
  const router = useRouter()
  const { lang } = useLang()

  useEffect(() => {
    router.replace('/profile?tab=account')
  }, [router])

  return (
    <div className="flex-1 flex items-center justify-center px-4 py-12">
      <MysticalLoader lang={lang} variant="page" />
    </div>
  )
}
