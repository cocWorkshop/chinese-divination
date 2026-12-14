'use client'

import { DivinationIcon } from '@/components/DivinationIcons'
import { useDivination } from '../DivinationContext'
import { T, inputCls, labelCls } from '../constants'
import CoinCastPanel from './fields/CoinCastPanel'
import FormSection from './fields/FormSection'

export default function LiuYaoForm() {
  const { form, setField, lang } = useDivination()
  return (
    <>
      <FormSection title={
        <span className="flex items-center gap-1.5">
          <DivinationIcon type="liuyao" className="w-4 h-4 text-gold-light" />
          <span>{T(lang, '占問', 'Inquiry')}</span>
        </span>
      }>
        <div>
          <label htmlFor="liuyao-question" className={labelCls}>{T(lang, '您的問題', 'Your Question')}</label>
          <textarea id="liuyao-question" className={inputCls + ' h-24 resize-none'} value={form.question} onChange={e => setField('question', e.target.value)} required placeholder={T(lang, '心中默念所問之事，一事一占，問題越具體越好...', 'Focus on one specific question...')} />
        </div>
      </FormSection>

      <CoinCastPanel
        field="liuyaoLines"
        title={
          <span className="flex items-center gap-1.5">
            <DivinationIcon type="liuyao" className="w-4 h-4 text-gold-light" />
            <span>{T(lang, '搖卦', 'Cast Hexagram')}</span>
          </span>
        }
        showReset={(linesLen) => linesLen > 0}
        resetLabel={T(lang, '重擲', 'Reset')}
        onReset={() => setField('liuyaoLines', '')}
      />
    </>
  )
}
