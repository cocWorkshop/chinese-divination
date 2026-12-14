'use client'

import { useRouter } from 'next/navigation'
import { NoticeIcon, LockSealIcon } from '@/components/DivinationIcons'
import { useDivination } from '../DivinationContext'
import { T } from '../constants'

/**
 * The form's primary action. Shows a "go to Karma shop" CTA when the user
 * lacks enough credits (and isn't in free paipanOnly mode), otherwise the
 * submit button with type-specific disabled rules (six lines required for
 * iching/liuyao, southern hemisphere blocked for bazi/ziwei).
 */
export default function SubmitButton() {
  const router = useRouter()
  const { type, lang, session, credits, paipanOnly, form, isSouthernHemisphere } = useDivination()

  const remaining = credits?.credits ?? credits?.divination?.remaining ?? 0
  const cost = credits?.costs?.[type] ?? 5
  const isAdmin = remaining === 999
  const hasEnough = isAdmin || paipanOnly || remaining >= cost

  if (session && credits && !isAdmin && !paipanOnly && !hasEnough) {
    return (
      <div className="space-y-2.5">
        <button
          type="button"
          onClick={() => router.push('/subscribe')}
          className="w-full py-3.5 min-h-[46px] rounded-xl font-serif font-semibold text-sm sm:text-base tracking-wider transition-all bg-[#261a0b] text-[#faf8f0] dark:bg-gold dark:text-[#191205] hover:opacity-90 active:scale-[0.99] cursor-pointer"
        >
          {T(lang, `機緣不足（需要 ${cost}）· 前往機緣商店 →`, `Not enough Karma (need ${cost}) · Karma Shop →`)}
        </button>
        <p className="text-xs text-center flex items-center justify-center gap-1.5" style={{ color: 'var(--text-muted)' }}>
          <NoticeIcon className="w-3.5 h-3.5 text-gold flex-shrink-0" />
          <span>
            {T(lang,
              '每日登入 +2 | 分享給朋友 +機緣 | 更多方式見機緣商店',
              'Daily login +2 | Share with friends | More at Credits Store'
            )}
          </span>
        </p>
      </div>
    )
  }

  return (
    <button
      type="submit"
      disabled={(isSouthernHemisphere && ['bazi', 'ziwei'].includes(type)) || (type === 'liuyao' && (!form.liuyaoLines || (JSON.parse(form.liuyaoLines || '[]')).length < 6)) || (type === 'iching' && (!form.ichingLines || (JSON.parse(form.ichingLines || '[]')).length < 6))}
      className="w-full py-3.5 min-h-[46px] rounded-xl font-serif font-semibold text-sm sm:text-base tracking-wider bg-[#261a0b] text-[#faf8f0] dark:bg-gold dark:text-[#191205] hover:opacity-90 active:scale-[0.99] transition-all disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center gap-2 cursor-pointer"
    >
      {!session ? (
        <>
          <LockSealIcon className="w-4 h-4 text-current" />
          <span>{T(lang, '登入並解卦 →', 'Sign in & Consult →')}</span>
        </>
      ) : paipanOnly ? (
        <span>{T(lang, '排盤 →', 'Calculate →')}</span>
      ) : !isAdmin ? (
        <span>{`${T(lang, '解卦', 'Consult Oracle')} · ${cost} ${T(lang, '機緣', 'Karma')} →`}</span>
      ) : (
        <span>{T(lang, '解卦 →', 'Consult Oracle →')}</span>
      )}
    </button>
  )
}
