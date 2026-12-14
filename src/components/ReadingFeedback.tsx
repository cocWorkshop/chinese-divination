'use client'

import { useState, useEffect, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useLang } from './LanguageContext'
import toast from 'react-hot-toast'
import { reportError } from '@/lib/errorReporter'
import { T } from '@/lib/i18n'

const ratingLabels: Record<number, { zh: string; en: string; emoji: string }> = {
  1: { zh: '不太準確', en: 'Inaccurate', emoji: '疏' },
  2: { zh: '有些偏差', en: 'Somewhat off', emoji: '偏' },
  3: { zh: '基本準確', en: 'Mostly accurate', emoji: '平' },
  4: { zh: '比較準確', en: 'Quite accurate', emoji: '準' },
  5: { zh: '非常精準', en: 'Very accurate', emoji: '神' },
}

const feedbackPrompts: Record<number, { zh: string; en: string }> = {
  1: { zh: '哪些方面不太準確？', en: 'What felt inaccurate?' },
  2: { zh: '哪些地方有偏差？', en: 'What seemed off?' },
  3: { zh: '有什麼可以改進的？', en: 'Any suggestions for improvement?' },
  4: { zh: '哪些分析讓您印象深刻？', en: 'What stood out to you?' },
  5: { zh: '哪些預測最讓您驚訝？', en: 'What surprised you most?' },
}

interface Props {
  readingId: string
  initialRating?: number | null
}

export default function ReadingFeedback({ readingId, initialRating }: Props) {
  const { lang } = useLang()
  const [rating, setRating] = useState<number | null>(initialRating ?? null)
  const [hoveredStar, setHoveredStar] = useState<number | null>(null)
  const [feedback, setFeedback] = useState('')
  const [showFeedback, setShowFeedback] = useState(false)
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(!!initialRating)
  const [feedbackSaved, setFeedbackSaved] = useState(false)
  const [feedbackLoaded, setFeedbackLoaded] = useState(false)
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  // Load existing feedback from API
  useEffect(() => {
    if (initialRating && !feedbackLoaded) {
      fetch(`/api/readings/${readingId}/feedback`)
        .then(r => r.ok ? r.json() : null)
        .then(data => {
          if (data) {
            if (data.rating) { setRating(data.rating); setSaved(true) }
            if (data.feedback) { setFeedback(data.feedback); setShowFeedback(true); setFeedbackSaved(true) }
          }
          setFeedbackLoaded(true)
        })
        .catch((err) => { reportError({ endpoint: `/api/readings/${readingId}/feedback`, error: err instanceof Error ? err.message : String(err) }); setFeedbackLoaded(true) })
    }
  }, [readingId, initialRating, feedbackLoaded])

  // Select rating (no auto-save)
  const handleRate = (star: number) => {
    const newRating = star === rating ? null : star
    setRating(newRating)
    setSaved(false)
    setFeedbackSaved(false)

    if (newRating !== null) {
      setShowFeedback(true)
      setTimeout(() => textareaRef.current?.focus(), 300)
    }
  }

  // Update feedback text (no auto-save)
  const handleFeedbackChange = (text: string) => {
    setFeedback(text)
    setFeedbackSaved(false)
  }

  // Submit rating + feedback together
  const handleSubmit = async () => {
    if (!rating) return
    try {
      setSaving(true)
      const res = await fetch(`/api/readings/${readingId}/feedback`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ rating, feedback: feedback || undefined }),
      })
      if (res.ok) {
        setSaved(true)
        setFeedbackSaved(true)
        toast.success(T(lang, '感謝您的反饋！', 'Thanks for your feedback!'), { icon: ratingLabels[rating].emoji, duration: 1500 })
      }
    } catch (err) { reportError({ endpoint: `/api/readings/${readingId}/feedback`, error: err instanceof Error ? err.message : String(err), context: 'submit' }) }
    setSaving(false)
  }

  const displayStar = hoveredStar ?? rating ?? 0
  const activeLabel = hoveredStar ? ratingLabels[hoveredStar] : (rating ? ratingLabels[rating] : null)

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.25 }}
      className="py-2"
    >
      {/* Inline Header + 5-Star Rating */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <svg
            width="15"
            height="15"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.7"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="text-gold flex-shrink-0"
            aria-hidden="true"
          >
            <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
          </svg>
          <h3 className="font-serif text-sm text-[var(--text-secondary)]">
            {T(lang, '您的評價', 'Your Feedback')}
          </h3>
          <AnimatePresence mode="wait">
            {activeLabel && (
              <motion.span
                key={displayStar}
                initial={{ opacity: 0, y: -3 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 3 }}
                transition={{ duration: 0.14 }}
                className="text-xs font-medium text-gold ml-1"
              >
                {T(lang, activeLabel.zh, activeLabel.en)}
              </motion.span>
            )}
          </AnimatePresence>
        </div>

        <div className="flex items-center gap-1">
          {[1, 2, 3, 4, 5].map(star => (
            <button
              key={star}
              type="button"
              onClick={() => handleRate(star)}
              onMouseEnter={() => setHoveredStar(star)}
              onMouseLeave={() => setHoveredStar(null)}
              disabled={saving}
              className="p-1 rounded-md cursor-pointer transition-transform hover:scale-110 active:scale-95 disabled:opacity-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-gold/70"
              aria-label={`${star} ${T(lang, '星', 'stars')}`}
            >
              <svg
                className="w-6 h-6 transition-colors duration-150"
                viewBox="0 0 24 24"
                fill={star <= displayStar ? 'var(--gold)' : 'none'}
                stroke={star <= displayStar ? 'var(--gold)' : 'var(--text-muted)'}
                strokeWidth={1.6}
              >
                <path strokeLinecap="round" strokeLinejoin="round" d="M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.519 4.674a1 1 0 00.95.69h4.915c.969 0 1.371 1.24.588 1.81l-3.976 2.888a1 1 0 00-.363 1.118l1.518 4.674c.3.922-.755 1.688-1.538 1.118l-3.976-2.888a1 1 0 00-1.176 0l-3.976 2.888c-.783.57-1.838-.197-1.538-1.118l1.518-4.674a1 1 0 00-.363-1.118l-3.976-2.888c-.784-.57-.38-1.81.588-1.81h4.914a1 1 0 00.951-.69l1.519-4.674z" />
              </svg>
            </button>
          ))}
        </div>
      </div>

      {/* Feedback text - progressive disclosure */}
      <AnimatePresence>
        {showFeedback && rating && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.22 }}
            className="overflow-hidden"
          >
            <div className="mt-3">
              <label className="block text-xs mb-1.5 text-[var(--text-muted)]">
                {T(lang, feedbackPrompts[rating].zh, feedbackPrompts[rating].en)}
                <span className="ml-1">
                  ({T(lang, '選填', 'optional')})
                </span>
              </label>
              <div className="relative">
                <textarea
                  ref={textareaRef}
                  value={feedback}
                  onChange={e => handleFeedbackChange(e.target.value)}
                  rows={2}
                  maxLength={500}
                  className="w-full rounded-lg px-3 py-2 text-sm resize-none border border-gold/25 focus:outline-none focus:border-gold/60 focus-visible:ring-2 focus-visible:ring-gold/30 transition-colors"
                  style={{
                    backgroundColor: 'var(--input-bg)',
                    color: 'var(--text-primary)',
                  }}
                  placeholder={T(lang, '分享您的感受...', 'Share your thoughts...')}
                />
                <div className="flex justify-between items-center mt-2">
                  <span className="text-[11px] text-[var(--text-muted)]">
                    {feedback.length}/500
                  </span>
                  <button
                    type="button"
                    onClick={handleSubmit}
                    disabled={saving || saved}
                    className={`px-4 py-1.5 rounded-lg text-xs font-medium transition-all disabled:opacity-60 focus:outline-none focus-visible:ring-2 focus-visible:ring-gold/80 ${
                      saved
                        ? 'bg-emerald-700/10 dark:bg-emerald-500/15 text-emerald-800 dark:text-emerald-400 border border-emerald-700/30 dark:border-emerald-500/35'
                        : 'bg-[#2d1f0e] text-[#faf8f0] dark:bg-[#d4a853] dark:text-[#181105] hover:opacity-90 cursor-pointer'
                    }`}
                  >
                    {saving ? T(lang, '提交中...', 'Submitting...') : saved ? `✓ ${T(lang, '已提交', 'Submitted')}` : T(lang, '提交反饋', 'Submit')}
                  </button>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  )
}
