'use client'

import type { ReactNode } from 'react'

/**
 * Frameless section container inside the unified DivinationForm sanctuary card.
 * Eliminates nested card-in-card borders while giving each field group a calm
 * serif heading and consistent rhythm.
 */
export default function FormSection({ title, children }: { title?: ReactNode; children: ReactNode }) {
  return (
    <div className="space-y-4">
      {title && (
        <div className="text-gold text-xs sm:text-sm font-serif font-medium tracking-wider flex items-center gap-1.5">
          {title}
        </div>
      )}
      {children}
    </div>
  )
}
