'use client'

import { DivinationIcon } from '@/components/DivinationIcons'
import { useDivination } from '../DivinationContext'
import { T, inputCls, labelCls } from '../constants'
import CoinCastPanel from './fields/CoinCastPanel'
import FormSection from './fields/FormSection'

export default function IChingForm() {
  const { form, setField, resetIchingCast, lang } = useDivination()
  return (
    <>
      <FormSection title={
        <span className="flex items-center gap-1.5">
          <DivinationIcon type="iching" className="w-4 h-4 text-gold-light" />
          <span>{T(lang, '占問', 'Inquiry')}</span>
        </span>
      }>
        <div>
          <label htmlFor="iching-question" className={labelCls}>{T(lang, '您的問題', 'Your Question')}</label>
          <textarea id="iching-question" className={inputCls + ' h-24 resize-none'} value={form.question} onChange={e => setField('question', e.target.value)} required placeholder={T(lang, '請詳述您想詢問的事情...', 'Describe your question in detail...')} />
        </div>
      </FormSection>
      <CoinCastPanel
        field="ichingLines"
        title={
          <span className="flex items-center gap-1.5">
            <DivinationIcon type="iching" className="w-4 h-4 text-gold-light" />
            <span>{T(lang, '起卦', 'Cast Hexagram')}</span>
          </span>
        }
        showReset={(_linesLen, currentLine) => currentLine > 0}
        resetLabel={T(lang, '重擲', 'Reset')}
        onReset={resetIchingCast}
      />
    </>
  )
}
