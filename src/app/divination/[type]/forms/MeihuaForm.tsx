'use client'

import { useState, useRef, useEffect, useCallback } from 'react'
import { DivinationIcon } from '@/components/DivinationIcons'
import { useDivination } from '../DivinationContext'
import { T, inputCls, labelCls } from '../constants'
import FormSection from './fields/FormSection'
import { haptics } from '@/lib/native'
import { cryptoUniformInt } from '@/lib/divination/cryptoRandom'
import {
  CONGENITAL_BAGUA,
  computeMeihuaPreview,
  getMeihuaTrigram,
} from '@/lib/divination/meihuaPreview'
import { playCastTick, playCastLand } from '@/lib/divination/castSound'

const YAO_ZH = ['初爻', '二爻', '三爻', '四爻', '五爻', '上爻'] as const
const YAO_EN = ['1st', '2nd', '3rd', '4th', '5th', '6th'] as const
const SPIN_CADENCE_MS = [65, 70, 80, 95, 115, 145, 185, 235] as const

type SpinMode = 'idle' | 'tick' | 'settle'

function parsePositiveInt(raw: string | undefined): number | null {
  if (!raw || !raw.trim()) return null
  const n = parseInt(raw, 10)
  if (!Number.isFinite(n) || n < 1) return null
  return Math.min(999, n)
}

export default function MeihuaForm() {
  const { form, setField, lang } = useDivination()
  const method = form.meihuaMethod || 'numbers'

  const [isSpinning, setIsSpinning] = useState(false)
  const [soundOn, setSoundOn] = useState(true)
  const [ringAngles, setRingAngles] = useState<[number, number]>([0, 0])
  const [ringTransition, setRingTransition] = useState('transform 0.55s cubic-bezier(0.16, 1, 0.3, 1)')

  const soundOnRef = useRef(soundOn)
  soundOnRef.current = soundOn
  const ringAnglesRef = useRef<[number, number]>([0, 0])
  const spinTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const isSpinningRef = useRef(false)

  const n1 = parsePositiveInt(form.num1)
  const n2 = parsePositiveInt(form.num2)
  const tri1 = n1 !== null ? getMeihuaTrigram(n1) : null
  const tri2 = n2 !== null ? getMeihuaTrigram(n2) : null
  const hexPreview = n1 !== null && n2 !== null ? computeMeihuaPreview(n1, n2) : null

  const advanceRings = useCallback((idx1: number | null, idx2: number | null, mode: SpinMode, stepMs = 550) => {
    const nextTransition =
      mode === 'tick'
        ? `transform ${stepMs}ms linear`
        : mode === 'settle'
          ? 'transform 0.62s cubic-bezier(0.16, 1, 0.3, 1)'
          : 'transform 0.55s cubic-bezier(0.16, 1, 0.3, 1)'

    const cur = ringAnglesRef.current
    const targets = [idx1, idx2]
    const updated: [number, number] = [cur[0], cur[1]]

    targets.forEach((gIdx, dialIdx) => {
      if (gIdx === null) return
      const targetMod = -((gIdx - 1) * 45)
      const currentAngle = cur[dialIdx]

      if (mode === 'tick' || mode === 'settle') {
        // Counter-rotate: upper dial CCW (-), lower dial CW (+) monotonically
        const diff = ((targetMod - currentAngle) % 360 + 360) % 360
        if (dialIdx === 0) {
          let delta = diff - 360
          if (delta > -70) delta -= 360
          if (mode === 'settle') delta -= 360
          updated[0] = currentAngle + delta
        } else {
          let delta = diff < 70 ? diff + 360 : diff
          if (mode === 'settle') delta += 360
          updated[1] = currentAngle + delta
        }
      } else {
        const diff = ((((targetMod - currentAngle) % 360) + 540) % 360) - 180
        updated[dialIdx] = currentAngle + diff
      }
    })

    ringAnglesRef.current = updated
    setRingTransition(nextTransition)
    setRingAngles(updated)
  }, [])

  // Sync ring positions when user types manually or draft/CTA hydrates values
  useEffect(() => {
    if (isSpinningRef.current) return
    advanceRings(tri1 ? tri1.idx : null, tri2 ? tri2.idx : null, 'idle')
  }, [tri1?.idx, tri2?.idx, advanceRings]) // eslint-disable-line react-hooks/exhaustive-deps

  // Cleanup active timers on unmount
  useEffect(() => {
    return () => {
      if (spinTimerRef.current !== null) clearTimeout(spinTimerRef.current)
    }
  }, [])

  const handleSpinNumbers = () => {
    if (isSpinningRef.current) return
    isSpinningRef.current = true
    setIsSpinning(true)
    haptics.diceToss()

    const finalN1 = cryptoUniformInt(1, 99)
    const finalN2 = cryptoUniformInt(1, 99)

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches

    if (prefersReducedMotion) {
      setField('num1', String(finalN1))
      setField('num2', String(finalN2))
      advanceRings(getMeihuaTrigram(finalN1).idx, getMeihuaTrigram(finalN2).idx, 'idle')
      playCastLand(soundOnRef.current, true)
      isSpinningRef.current = false
      setIsSpinning(false)
      return
    }

    let step = 0
    const runBeat = () => {
      if (step < SPIN_CADENCE_MS.length) {
        const dt = SPIN_CADENCE_MS[step]
        const tmp1 = cryptoUniformInt(1, 99)
        const tmp2 = cryptoUniformInt(1, 99)
        setField('num1', String(tmp1))
        setField('num2', String(tmp2))
        advanceRings(getMeihuaTrigram(tmp1).idx, getMeihuaTrigram(tmp2).idx, 'tick', dt)
        playCastTick(soundOnRef.current)
        step++
        spinTimerRef.current = setTimeout(runBeat, dt)
      } else {
        setField('num1', String(finalN1))
        setField('num2', String(finalN2))
        advanceRings(getMeihuaTrigram(finalN1).idx, getMeihuaTrigram(finalN2).idx, 'settle')
        spinTimerRef.current = setTimeout(() => {
          playCastLand(soundOnRef.current, true)
          isSpinningRef.current = false
          setIsSpinning(false)
          spinTimerRef.current = null
        }, 560)
      }
    }

    runBeat()
  }

  return (
    <FormSection
      title={
        <span className="flex items-center gap-1.5">
          <DivinationIcon type="meihua" className="w-4 h-4 text-gold-light" />
          <span>{T(lang, '梅花易數起卦', 'Plum Blossom Divination')}</span>
        </span>
      }
    >
      <div>
        <label htmlFor="meihua-question" className={labelCls}>
          {T(lang, '您的問題', 'Your Question')}
        </label>
        <textarea
          id="meihua-question"
          className={inputCls + ' h-24 resize-none'}
          value={form.question}
          onChange={e => setField('question', e.target.value)}
          required
          placeholder={T(lang, '詳述想預測的事項...', 'Describe what you want to predict...')}
        />
      </div>

      <div>
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3.5">
          <label className={labelCls + ' mb-0'}>{T(lang, '起卦方式', 'Casting Method')}</label>
          <div className="inline-flex p-0.5 rounded-xl bg-elevated/70 border border-gold/20">
            <button
              type="button"
              className={`px-3.5 py-1.5 rounded-lg text-xs font-serif font-medium transition-all cursor-pointer ${
                method === 'numbers'
                  ? 'bg-[#261a0b] text-[#faf8f0] dark:bg-gold dark:text-[#191205] shadow-sm'
                  : 'text-foreground/65 hover:text-foreground'
              }`}
              onClick={() => setField('meihuaMethod', 'numbers')}
            >
              {T(lang, '報數起卦', 'Number Casting')}
            </button>
            <button
              type="button"
              className={`px-3.5 py-1.5 rounded-lg text-xs font-serif font-medium transition-all cursor-pointer ${
                method === 'time'
                  ? 'bg-[#261a0b] text-[#faf8f0] dark:bg-gold dark:text-[#191205] shadow-sm'
                  : 'text-foreground/65 hover:text-foreground'
              }`}
              onClick={() => setField('meihuaMethod', 'time')}
            >
              {T(lang, '時間起卦', 'Time Casting')}
            </button>
          </div>
        </div>

        {method === 'numbers' ? (
          <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-center">
            {/* Left: Dual Spinning BaGua Trigram Dials */}
            <div className="md:col-span-7 xj-cast-stage relative rounded-2xl p-4 sm:p-5 flex flex-col items-center gap-4">
              <div className="w-full flex items-center justify-end">
                <button
                  type="button"
                  onClick={() => setSoundOn(s => !s)}
                  className="px-2.5 py-1 rounded-full text-[11px] border border-gold/20 bg-surface/50 text-foreground/65 hover:text-gold hover:border-gold/40 transition-colors cursor-pointer"
                >
                  {soundOn ? T(lang, '有聲', 'Sound') : T(lang, '靜音', 'Muted')}
                </button>
              </div>

              <div className="flex flex-wrap items-center justify-center gap-5 sm:gap-7">
                {[
                  {
                    id: 'meihua-num1',
                    fieldKey: 'num1' as const,
                    label: T(lang, '上卦', 'Upper'),
                    val: form.num1 || '',
                    trigram: tri1,
                    angle: ringAngles[0],
                  },
                  {
                    id: 'meihua-num2',
                    fieldKey: 'num2' as const,
                    label: T(lang, '下卦', 'Lower'),
                    val: form.num2 || '',
                    trigram: tri2,
                    angle: ringAngles[1],
                  },
                ].map(dial => (
                  <div
                    key={dial.id}
                    className="relative w-[184px] h-[184px] flex items-center justify-center"
                  >
                    {/* Top 12 o'clock golden pointer */}
                    <div
                      className="absolute -top-1 left-1/2 -translate-x-1/2 w-0 h-0 border-l-[5px] border-l-transparent border-r-[5px] border-r-transparent border-t-[7px] border-t-gold z-[3]"
                      aria-hidden="true"
                    />

                    {/* Rotating BaGua Ring */}
                    <div
                      className="xj-bagua-ring absolute inset-0 rounded-full border border-gold/20"
                      style={{
                        transform: `rotate(${dial.angle}deg)`,
                        transition: ringTransition,
                      }}
                    >
                      {CONGENITAL_BAGUA.map(g => {
                        const deg = (g.idx - 1) * 45
                        const isLit = dial.trigram?.idx === g.idx
                        return (
                          <span
                            key={g.idx}
                            className={`xj-bagua-spoke ${isLit ? 'is-lit' : ''}`}
                            style={{
                              transform: `rotate(${deg}deg) translateY(-74px) rotate(${-(deg + dial.angle)}deg)`,
                              transition: `color 0.16s ease, opacity 0.16s ease, text-shadow 0.16s ease, ${ringTransition}`,
                            }}
                          >
                            {g.symbol}
                          </span>
                        )
                      })}
                    </div>

                    {/* Editable Center Core */}
                    <div className="relative z-[2] w-[108px] h-[108px] rounded-full bg-surface border border-gold/35 shadow-md flex flex-col items-center justify-center gap-0.5 focus-within:border-gold focus-within:ring-2 focus-within:ring-gold/25 transition-all">
                      <label htmlFor={dial.id} className="text-[10.5px] text-foreground/55 tracking-wider">
                        {dial.label}
                      </label>
                      <input
                        id={dial.id}
                        type="number"
                        min={1}
                        max={999}
                        required={method === 'numbers'}
                        placeholder="—"
                        value={dial.val}
                        onChange={e => setField(dial.fieldKey, e.target.value)}
                        className="xj-dial-input w-[74px] bg-transparent border-none text-center font-serif text-3xl font-bold text-gold outline-none leading-none p-0 placeholder:text-foreground/30"
                      />
                      <span className="font-serif text-[11px] text-foreground/75 h-4 leading-4">
                        {dial.trigram
                          ? `${dial.trigram.symbol} ${T(lang, dial.trigram.nameZh, dial.trigram.nameEn)} · ${T(lang, dial.trigram.elementZh, dial.trigram.elementEn)}`
                          : '—'}
                      </span>
                    </div>
                  </div>
                ))}
              </div>

              <div className="w-full max-w-[240px] pt-1">
                <button
                  type="button"
                  disabled={isSpinning}
                  onClick={handleSpinNumbers}
                  className="w-full min-h-[44px] px-4 py-2.5 rounded-xl font-serif text-sm font-semibold tracking-wider bg-[#261a0b] text-[#faf8f0] dark:bg-gold dark:text-[#191205] hover:opacity-90 active:scale-[0.98] disabled:opacity-50 transition-all cursor-pointer"
                >
                  {T(lang, '轉盤取數', 'Spin Dials')}
                </button>
              </div>
            </div>

            {/* Right: Live 6-Line Hexagram & Moving-Line Preview */}
            <div className="md:col-span-5 rounded-2xl p-4 bg-surface/60 border border-gold/15 flex flex-col gap-3.5">
              <div className="flex items-baseline justify-between gap-2">
                <strong className="font-serif text-base text-gold font-semibold">
                  {hexPreview
                    ? T(
                        lang,
                        `${hexPreview.hexNameZh}（${hexPreview.upper.nameZh}上 ${hexPreview.lower.nameZh}下）`,
                        hexPreview.hexNameEn
                      )
                    : T(lang, '本卦預覽', 'Hexagram Preview')}
                </strong>
                <span className="text-xs text-foreground/60 whitespace-nowrap">
                  {hexPreview
                    ? T(lang, `${YAO_ZH[hexPreview.changingLine - 1]}動`, `Line ${hexPreview.changingLine} Moving`)
                    : T(lang, '待取數', 'Pending')}
                </span>
              </div>

              <div className="flex flex-col gap-1.5">
                {[5, 4, 3, 2, 1, 0].map(i => {
                  const isMoving = hexPreview ? hexPreview.changingLine === i + 1 : false
                  const isYang = hexPreview ? hexPreview.lines[i] === 1 : null
                  return (
                    <div
                      key={i}
                      className={`grid grid-cols-[32px_1fr_28px] items-center gap-2.5 px-2 py-1 rounded-lg transition-colors ${
                        isMoving ? 'bg-amber-500/10' : ''
                      }`}
                    >
                      <span className="font-serif text-[11px] text-foreground/55">
                        {T(lang, YAO_ZH[i], YAO_EN[i])}
                      </span>
                      <div className="flex items-center h-3">
                        {isYang === null ? (
                          <div className="w-full border-t border-dashed border-gold/20" />
                        ) : isYang ? (
                          <div
                            className={`w-full h-[7px] rounded-sm ${
                              isMoving
                                ? 'bg-gold shadow-[0_0_10px_rgba(224,184,101,0.45)]'
                                : 'bg-foreground/85'
                            }`}
                          />
                        ) : (
                          <div className="w-full flex gap-3">
                            <span
                              className={`flex-1 h-[7px] rounded-sm ${
                                isMoving
                                  ? 'bg-gold shadow-[0_0_10px_rgba(224,184,101,0.45)]'
                                  : 'bg-foreground/85'
                              }`}
                            />
                            <span
                              className={`flex-1 h-[7px] rounded-sm ${
                                isMoving
                                  ? 'bg-gold shadow-[0_0_10px_rgba(224,184,101,0.45)]'
                                  : 'bg-foreground/85'
                              }`}
                            />
                          </div>
                        )}
                      </div>
                      <span className="text-right text-[10.5px] font-semibold text-amber-600 dark:text-amber-400">
                        {isMoving ? T(lang, '動', '✕') : ''}
                      </span>
                    </div>
                  )
                })}
              </div>

              <p className="text-[11.5px] text-foreground/55 leading-relaxed">
                {T(lang, '點盤心可直接改數（1–999）', 'Tap either dial center to type (1–999)')}
              </p>
            </div>
          </div>
        ) : (
          <div>
            <label htmlFor="meihua-reading-time" className={labelCls}>
              {T(lang, '起卦時間', 'Reading Date/Time')}
            </label>
            <input
              id="meihua-reading-time"
              type="datetime-local"
              className={inputCls}
              value={form.readingDateTime}
              onChange={e => setField('readingDateTime', e.target.value)}
            />
            <p className="text-foreground/50 text-xs mt-1.5">
              {T(lang, '默認為當前時間，以年月日時干支數起卦', 'Defaults to current time. Casts by lunar calendar date and shichen.')}
            </p>
          </div>
        )}
      </div>
    </FormSection>
  )
}
