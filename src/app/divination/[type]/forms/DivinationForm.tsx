'use client'

import { motion } from 'framer-motion'
import { useDivination } from '../DivinationContext'
import { T } from '../constants'
import { PAIPAN_EXPLANATION } from '../../guidanceConfig'
import HelpTooltip from '@/components/HelpTooltip'
import BaziForm from './BaziForm'
import ZiweiForm from './ZiweiForm'
import IChingForm from './IChingForm'
import LiuYaoForm from './LiuYaoForm'
import QimenForm from './QimenForm'
import FengshuiForm from './FengshuiForm'
import MeihuaForm from './MeihuaForm'
import OtherForm from './OtherForm'
import TargetPersonSelect from './TargetPersonSelect'
import CreditsDisplay from './CreditsDisplay'
import PrivacySettings from './PrivacySettings'
import SubmitButton from './SubmitButton'

const PAIPAN_TYPES = ['bazi', 'ziwei', 'qimen', 'meihua']

function PerTypeFields({ type }: { type: string }) {
  switch (type) {
    case 'bazi': return <BaziForm />
    case 'iching': return <IChingForm />
    case 'liuyao': return <LiuYaoForm />
    case 'ziwei': return <ZiweiForm />
    case 'qimen': return <QimenForm />
    case 'fengshui': return <FengshuiForm />
    case 'meihua': return <MeihuaForm />
    case 'other': return <OtherForm />
    default: return null
  }
}

/**
 * Stage 1 — the input form. Composes the mode switch, target-person
 * selector, per-type fields, credits, privacy controls and submit button.
 * Dispatches the per-type section via PerTypeFields (mirrors ResultRenderer).
 */
export default function DivinationForm() {
  const { type, lang, paipanOnly, setPaipanOnly, handleSubmit } = useDivination()

  return (
    <motion.form
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      onSubmit={handleSubmit}
      className="oriental-sanctuary-card p-5 sm:p-7 space-y-5"
    >
      {/* Mode switch — Full Reading vs Chart Only. Clean segmented control. */}
      {PAIPAN_TYPES.includes(type) && (
        <div className="flex items-center justify-between gap-2 pb-4 border-b border-gold/15">
          <div className="inline-flex p-0.5 rounded-xl bg-elevated/70 border border-gold/20">
            <button
              type="button"
              onClick={() => setPaipanOnly(false)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-serif font-medium transition-all cursor-pointer ${
                !paipanOnly
                  ? 'bg-[#261a0b] text-[#faf8f0] dark:bg-gold dark:text-[#191205] shadow-sm'
                  : 'text-foreground/65 hover:text-foreground'
              }`}
            >
              {T(lang, PAIPAN_EXPLANATION.fullReadingLabel.zh, PAIPAN_EXPLANATION.fullReadingLabel.en)}
            </button>
            <button
              type="button"
              onClick={() => setPaipanOnly(true)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-serif font-medium transition-all cursor-pointer ${
                paipanOnly
                  ? 'bg-[#261a0b] text-[#faf8f0] dark:bg-gold dark:text-[#191205] shadow-sm'
                  : 'text-foreground/65 hover:text-foreground'
              }`}
            >
              {T(lang, PAIPAN_EXPLANATION.buttonLabel.zh, PAIPAN_EXPLANATION.buttonLabel.en)}
            </button>
          </div>
          <HelpTooltip
            content={T(lang, PAIPAN_EXPLANATION.tooltip.zh, PAIPAN_EXPLANATION.tooltip.en)}
            title={T(lang, '只排盤模式說明', 'Chart Only Mode Note')}
          />
        </div>
      )}

      {/* Target Person Selection — bazi/ziwei only */}
      {['bazi', 'ziwei'].includes(type) && <TargetPersonSelect />}

      {/* Per-type fields */}
      <PerTypeFields type={type} />

      {/* Quiet Footer: Karma balance + Privacy disclosure + Primary Submit */}
      <div className="pt-4 border-t border-gold/15 space-y-3.5">
        <CreditsDisplay />
        <PrivacySettings />
        <SubmitButton />
      </div>
    </motion.form>
  )
}
