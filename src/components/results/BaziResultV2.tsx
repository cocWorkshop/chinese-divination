'use client'

import { useState, useEffect, useMemo } from 'react'
import { motion } from 'framer-motion'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import toast from 'react-hot-toast'
import { useLang } from '../LanguageContext'
import XuanjiChatCard from './XuanjiChatCard'
import EditorialSectionMatrix from './EditorialSectionMatrix'
import StreamingKeyPredictions from './StreamingKeyPredictions'
import StreamingKeyAdvice from './StreamingKeyAdvice'
import {
  ELEMENT_TEXT,
  ELEMENT_BAR,
  ELEMENT_PILL,
  LUCK_TAG_CLASS,
  FiveElementIcon,
} from './resultTheme'
import type { DivinationResultProps, BaziDataV2, ShenShaEntry, LiuNianEntry, AnnualFortuneYear, DetailedAnnualFortunesMap } from '@/types/divination'
import { T } from '@/lib/i18n'
import {
  isDaYunUnlocked,
  FREE_DAYUN_LIMIT,
  generateLiuNianAnalysis,
  evaluateLiuNianLuck,
} from '@/lib/baziCalculator'
import {
  BaZiIcon,
  CareerIcon,
  MarriageIcon,
  WealthIcon,
  HealthIcon,
  ScrollIcon,
  KeyPredictionIcon,
  SparkleIcon,
  LockSealIcon,
  UnlockSealIcon,
  CloseIcon,
  RefreshIcon,
} from '@/components/DivinationIcons'

const STEM_ELEMENT_MAP: Record<string, string> = {
  '甲': '木', '乙': '木', '丙': '火', '丁': '火', '戊': '土',
  '己': '土', '庚': '金', '辛': '金', '壬': '水', '癸': '水',
}
const BRANCH_ELEMENT_MAP: Record<string, string> = {
  '子': '水', '丑': '土', '寅': '木', '卯': '木', '辰': '土', '巳': '火',
  '午': '火', '未': '土', '申': '金', '酉': '金', '戌': '土', '亥': '水',
}
const charElement = (ch: string): string => STEM_ELEMENT_MAP[ch] || BRANCH_ELEMENT_MAP[ch] || ''

const elClr = ELEMENT_TEXT
const elBar = ELEMENT_BAR

const sectionsList = [
  { key: 'overview', label: '總覽', en: 'Overview', icon: <BaZiIcon size={16} /> },
  { key: 'career', label: '事業', en: 'Career', icon: <CareerIcon size={16} /> },
  { key: 'marriage', label: '婚姻', en: 'Marriage', icon: <MarriageIcon size={16} /> },
  { key: 'wealth', label: '財運', en: 'Wealth', icon: <WealthIcon size={16} /> },
  { key: 'health', label: '健康', en: 'Health', icon: <HealthIcon size={16} /> },
]

export default function BaziResultV2({ data, isShared, rawResult, readingId, chatMessages, streaming }: DivinationResultProps) {
  const d = data as unknown as BaziDataV2
  const { lang } = useLang()
  // Chart-only (排盤) reading: the chart fields are present but there are no
  // LLM-written sections, so hide the section drawers and the Q&A card.
  const isPaipan = Boolean((data as { paipanOnly?: boolean }).paipanOnly)
  // Reveal the Xuanji Q&A only after streaming completes (the 3 auto-generated
  // suggested questions are ready by then); hide it during streaming.
  const qaReady = !streaming

  const [selectedDaYunIndex, setSelectedDaYunIndex] = useState<number>(() => {
    if (!d.daYun || d.daYun.length === 0) return 0
    const currentYear = new Date().getFullYear()
    const currentIdx = d.daYun.findIndex(dy => currentYear >= dy.startYear && currentYear <= dy.endYear)
    return currentIdx >= 0 ? currentIdx : 0
  })

  const [unlockedDecades, setUnlockedDecades] = useState<number[]>(() => {
    const fromData = Array.isArray(d.unlockedDecades) ? d.unlockedDecades : []
    return Array.from(new Set([0, 1, 2, ...fromData]))
  })
  const [freeDaYunLimit, setFreeDaYunLimit] = useState<number>(FREE_DAYUN_LIMIT)
  const [unlockCost, setUnlockCost] = useState<number>(1)

  useEffect(() => {
    fetch('/api/credits')
      .then(r => (r.ok ? r.json() : null))
      .then(info => {
        if (typeof info?.rules?.freeDaYunLimit === 'number') setFreeDaYunLimit(info.rules.freeDaYunLimit)
        if (typeof info?.rules?.costDayunUnlock === 'number') setUnlockCost(info.rules.costDayunUnlock)
        else if (typeof info?.costs?.dayun_unlock === 'number') setUnlockCost(info.costs.dayun_unlock)
      })
      .catch(() => {})
  }, [])

  const [activeLiuNianYear, setActiveLiuNianYear] = useState<number | null>(null)
  const [detailedFortunes, setDetailedFortunes] = useState<DetailedAnnualFortunesMap>(() => {
    return (d.detailedAnnualFortunes || {}) as DetailedAnnualFortunesMap
  })
  const [generatingDecade, setGeneratingDecade] = useState<number | null>(null)

  const handleGenerateAnnualFortune = async (decadeIdx: number, activeDaYun: any, force = false) => {
    if (generatingDecade !== null) return
    if (!readingId) {
      toast.error(T(lang, '請先登入或保存占卜記錄後再推演流年精批', 'Please save reading to channel annual fortune'))
      return
    }
    setGeneratingDecade(decadeIdx)
    try {
      // Auto-unlock with credits if decade >= freeDaYunLimit and not yet unlocked
      if (!isDaYunUnlocked(decadeIdx, unlockedDecades, freeDaYunLimit)) {
        const unlockRes = await fetch('/api/credits/consume', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            type: 'dayun_unlock',
            decadeIndex: decadeIdx,
            readingId,
          }),
        })
        if (!unlockRes.ok) {
          if (unlockRes.status === 402) {
            toast.error(T(lang, '機緣點不足，請獲取更多機緣後重試', 'Insufficient Karma credits. Please acquire more credits.'))
          } else {
            toast.error(T(lang, '解鎖大運流年失敗，請稍後重試', 'Unlock failed. Please retry.'))
          }
          return
        }
        const unlockData = await unlockRes.json()
        if (!unlockData.success) {
          toast.error(T(lang, '解鎖大運流年失敗，請稍後重試', 'Unlock failed. Please retry.'))
          return
        }
        const nextUnlocked = unlockData.unlockedDecades || Array.from(new Set([...unlockedDecades, decadeIdx]))
        setUnlockedDecades(nextUnlocked)
      }

      const res = await fetch(`/api/readings/${readingId}/annual-fortune`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: 'bazi',
          decadeIndex: decadeIdx,
          decadeInfo: {
            startYear: activeDaYun.startYear,
            endYear: activeDaYun.endYear,
            startAge: activeDaYun.startAge,
            endAge: activeDaYun.endAge,
            stem: activeDaYun.stem,
            branch: activeDaYun.branch,
            nayin: activeDaYun.nayin,
            theme: d.daYunAnalysis?.[decadeIdx]?.theme,
          },
          lang,
          ...(force ? { force: true } : {}),
        }),
      })
      const data = await res.json()
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Generation failed')
      }
      setDetailedFortunes(prev => ({
        ...prev,
        [`decade_${decadeIdx}`]: data.fortunes,
      }))
      const currentYear = new Date().getFullYear()
      const targetYear = data.fortunes.some((f: AnnualFortuneYear) => f.year === currentYear)
        ? currentYear
        : data.fortunes[0]?.year
      if (targetYear) setActiveLiuNianYear(targetYear)
      toast.success(T(lang, '本步大運十年流年深度精批已生成！', '10-Year annual fortunes channeled!'))
    } catch {
      toast.error(T(lang, '推演十年流年精批失敗，請稍後重試', 'Failed to generate annual fortunes. Please retry.'))
    } finally {
      setGeneratingDecade(null)
    }
  }

  const pillars = [
    { label: '年柱', en: 'Year', data: d.pillars?.year },
    { label: '月柱', en: 'Month', data: d.pillars?.month },
    { label: '日柱', en: 'Day', data: d.pillars?.day },
    { label: '時柱', en: 'Hour', data: d.pillars?.hour },
  ]

  // 命宫/身宫/胎元 rendered as extra columns AHEAD of the four pillars (only
  // those with computed pillar data show). `palaceCount` marks where the
  // visual divider before 年柱 goes.
  const makePalaceFallback = (p?: { stem: string; branch: string; nayin?: string; pillar?: string }) => {
    if (!p) return undefined
    return {
      stem: p.stem,
      branch: p.branch,
      element: charElement(p.stem),
      nayin: p.nayin || '',
      hiddenStems: [],
      tenGods: [],
      changSheng: '',
      kongWang: [],
      shenSha: [],
    }
  }

  const palaceColumns = [
    { label: '命宮', en: 'Life', data: d.ownSignPillar || makePalaceFallback(d.mingGong) },
    { label: '身宮', en: 'Body', data: d.bodySignPillar || makePalaceFallback(d.shenGong) },
    { label: '胎元', en: 'Fetal', data: d.fetalOriginPillar || makePalaceFallback(d.taiYuan) },
  ].filter(c => c.data)
  const palaceCount = palaceColumns.length
  const tableColumns = [...palaceColumns, ...pillars]

  const fe = d.fiveElements || {}
  const feEntries: [string, number][] = [
    ['木', fe.wood || 0], ['火', fe.fire || 0], ['土', fe.earth || 0], ['金', fe.metal || 0], ['水', fe.water || 0],
  ]
  const feMax = Math.max(...feEntries.map(([, v]) => v), 1)
  const tst = d.trueSolarTime
  const allPillarShenSha = pillars.some(p => (p.data?.shenSha?.length || 0) > 0)
  const br = d.branchRelationships

  return (
    <div className="space-y-3 sm:space-y-4">

      {/* ═══ CHART DATA — Unified Oriental Sanctuary Chart Card (no redundant header bar) ═══
          Single anchor card: Golden-Ratio Four Pillars (with Five-Element icons
          beside every Stem/Branch & Day Pillar spotlight) + Day Master & Five Elements
          + Branch Relationships + Xiao Yun cleanly below the chart. */}
      <div className="oriental-sanctuary-card p-5 sm:p-6 mb-5">
        <div className="space-y-6">
          {/* Four Pillars Table */}
          <div>
            {tst && (
              <div className="flex flex-wrap items-center gap-1.5 mb-2.5 text-[11px]">
                <span className="text-gold">{T(lang, '真太陽時：', 'True Solar Time: ')}</span>
                <span className="text-[var(--text-muted)]">
                  {tst.originalTime} → {tst.correctedTime} ({tst.correctionMinutes >= 0 ? '+' : ''}{tst.correctionMinutes.toFixed(0)}min)
                </span>
                {tst.shichenChanged && (
                  <span className="text-amber-700 dark:text-amber-300 text-[10px] border border-amber-700/30 dark:border-amber-400/30 bg-amber-700/10 dark:bg-amber-400/10 px-1.5 py-0.5 rounded">
                    {T(lang, '時辰已變', 'Hour shifted')}
                  </span>
                )}
              </div>
            )}
            <div className="overflow-x-auto lg:overflow-x-visible">
              <table className={`w-full text-center border-collapse ${palaceCount > 0 ? 'min-w-[540px] lg:min-w-0 lg:table-fixed' : 'min-w-[400px] lg:min-w-0 lg:table-fixed'}`}>
                {/* Golden-ratio (38.2% : 61.8%) column proportions:
                    compact left auxiliary zone (label + 命宮/身宮/胎元 = 38.2%) vs commanding right Four Pillars (年/月/日/時 = 61.8%). */}
                <colgroup>
                  <col
                    style={{
                      width:
                        palaceCount === 3
                          ? '6.4%'
                          : palaceCount === 2
                          ? '7%'
                          : palaceCount === 1
                          ? '8%'
                          : '10%',
                    }}
                  />
                  {tableColumns.map((col, ci) => {
                    const isAux = ci < palaceCount
                    const pct = isAux
                      ? palaceCount === 3
                        ? '10.6%'
                        : palaceCount === 2
                        ? '12.5%'
                        : '13%'
                      : palaceCount === 3
                      ? '15.45%'
                      : palaceCount === 2
                      ? '17%'
                      : palaceCount === 1
                      ? '19.75%'
                      : '22.5%'
                    return <col key={col.label} style={{ width: pct }} />
                  })}
                </colgroup>
                <thead>
                  <tr className="border-b border-gold/15">
                    <td className="text-[var(--text-muted)] text-[11px] py-2 text-left" />
                    {tableColumns.map((p, ci) => {
                      const isDay = p.label === '日柱'
                      const isAux = ci < palaceCount
                      return (
                        <td
                          key={p.label}
                          className={`py-2 ${
                            isDay
                              ? 'text-xs sm:text-[13px] font-serif text-gold font-semibold bg-gold/[0.06] rounded-t-lg'
                              : isAux
                              ? 'text-[11px] text-[var(--text-muted)] font-normal'
                              : 'text-xs sm:text-[13px] font-serif text-[var(--text-primary)] font-medium'
                          }${ci === palaceCount - 1 ? ' border-r border-gold/25 pr-2.5' : ''}${ci === palaceCount && palaceCount > 0 ? ' pl-2.5' : ''}`}
                        >
                          {T(lang, p.label, p.en)}
                        </td>
                      )
                    })}
                  </tr>
                </thead>
                <tbody>
                  <tr className="border-b border-gold/10">
                    <td className="text-[var(--text-muted)] text-[11px] py-1.5 text-left">{T(lang, '主星', 'God')}</td>
                    {tableColumns.map(({ label, data: p }, ci) => {
                      const isDay = label === '日柱'
                      const isAux = ci < palaceCount
                      const god = isDay ? T(lang, '日主', 'Self') : p?.tenGods?.[0]?.god || ''
                      return (
                        <td
                          key={label}
                          className={`py-1.5 ${
                            isDay
                              ? 'text-xs text-gold font-semibold bg-gold/[0.06]'
                              : isAux
                              ? 'text-[11px] text-[var(--text-muted)]'
                              : 'text-xs text-[var(--text-secondary)] font-medium'
                          }${ci === palaceCount - 1 ? ' border-r border-gold/25 pr-2.5' : ''}${ci === palaceCount && palaceCount > 0 ? ' pl-2.5' : ''}`}
                        >
                          {god}
                        </td>
                      )
                    })}
                  </tr>
                  <tr>
                    <td className="text-[var(--text-muted)] text-[11px] pt-3 pb-1 text-left">{T(lang, '天干', 'Stem')}</td>
                    {tableColumns.map(({ label, data: p }, ci) => {
                      const isDay = label === '日柱'
                      const isMainPillar = ci >= palaceCount
                      const el = charElement(p?.stem || '')
                      return (
                        <td
                          key={label}
                          className={`pt-3 pb-1 ${isDay ? 'bg-gold/[0.06]' : ''}${ci === palaceCount - 1 ? ' border-r border-gold/25 pr-2.5' : ''}${ci === palaceCount && palaceCount > 0 ? ' pl-2.5' : ''}`}
                        >
                          <span className={`inline-flex items-center justify-center ${isMainPillar ? 'gap-1' : 'gap-0.5 opacity-80'} ${elClr[el] || 'text-[var(--text-primary)]'}`}>
                            <span className={`${isMainPillar ? 'text-2xl sm:text-[1.7rem]' : 'text-base sm:text-lg'} font-serif font-bold leading-none`}>
                              {p?.stem || '?'}
                            </span>
                            {el && (
                              <span className="inline-flex flex-col items-center leading-none opacity-90">
                                <FiveElementIcon element={el} size={isMainPillar ? 11 : 10} />
                                <span className={`${isMainPillar ? 'text-[10px]' : 'text-[9px]'} font-medium mt-0.5`}>{el}</span>
                              </span>
                            )}
                          </span>
                        </td>
                      )
                    })}
                  </tr>
                  <tr className="border-b border-gold/10">
                    <td className="text-[var(--text-muted)] text-[11px] pt-1 pb-3 text-left">{T(lang, '地支', 'Branch')}</td>
                    {tableColumns.map(({ label, data: p }, ci) => {
                      const isDay = label === '日柱'
                      const isMainPillar = ci >= palaceCount
                      const el = charElement(p?.branch || '')
                      return (
                        <td
                          key={label}
                          className={`pt-1 pb-3 ${isDay ? 'bg-gold/[0.06]' : ''}${ci === palaceCount - 1 ? ' border-r border-gold/25 pr-2.5' : ''}${ci === palaceCount && palaceCount > 0 ? ' pl-2.5' : ''}`}
                        >
                          <span className={`inline-flex items-center justify-center ${isMainPillar ? 'gap-1' : 'gap-0.5 opacity-80'} ${elClr[el] || 'text-[var(--text-primary)]'}`}>
                            <span className={`${isMainPillar ? 'text-2xl sm:text-[1.7rem]' : 'text-base sm:text-lg'} font-serif font-bold leading-none`}>
                              {p?.branch || '?'}
                            </span>
                            {el && (
                              <span className="inline-flex flex-col items-center leading-none opacity-90">
                                <FiveElementIcon element={el} size={isMainPillar ? 11 : 10} />
                                <span className={`${isMainPillar ? 'text-[10px]' : 'text-[9px]'} font-medium mt-0.5`}>{el}</span>
                              </span>
                            )}
                          </span>
                        </td>
                      )
                    })}
                  </tr>
                  <tr className="border-b border-gold/10">
                    <td className="text-[var(--text-muted)] text-[11px] py-1.5 text-left">{T(lang, '藏干', 'Hidden')}</td>
                    {tableColumns.map(({ label, data: p }, ci) => {
                      const isDay = label === '日柱'
                      const isAux = ci < palaceCount
                      return (
                        <td
                          key={label}
                          className={`${isAux ? 'text-[10.5px] opacity-80' : 'text-xs'} py-1.5 px-1 leading-snug ${isDay ? 'bg-gold/[0.06]' : ''}${ci === palaceCount - 1 ? ' border-r border-gold/25 pr-2.5' : ''}${ci === palaceCount && palaceCount > 0 ? ' pl-2.5' : ''}`}
                        >
                          <div className="flex flex-wrap items-center justify-center gap-x-1 gap-y-0.5">
                            {(p?.hiddenStems || []).map((hs, i) => {
                              const hEl = STEM_ELEMENT_MAP[hs] || ''
                              return (
                                <span key={i} className={`inline-block ${elClr[hEl] || 'text-[var(--text-muted)]'}`}>
                                  {hs}{hEl}
                                </span>
                              )
                            })}
                          </div>
                        </td>
                      )
                    })}
                  </tr>
                  <tr className="border-b border-gold/10">
                    <td className="text-[var(--text-muted)] text-[11px] py-1.5 text-left">{T(lang, '副星', 'Sub')}</td>
                    {tableColumns.map(({ label, data: p }, ci) => {
                      const isAux = ci < palaceCount
                      return (
                        <td
                          key={label}
                          className={`${isAux ? 'text-[10.5px] text-[var(--text-muted)] opacity-80' : 'text-xs text-[var(--text-secondary)]'} py-1.5 leading-tight ${label === '日柱' ? 'bg-gold/[0.06]' : ''}${ci === palaceCount - 1 ? ' border-r border-gold/25 pr-2.5' : ''}${ci === palaceCount && palaceCount > 0 ? ' pl-2.5' : ''}`}
                        >
                          {(p?.tenGods || []).slice(1).map((tg, i) => <div key={i}>{tg.god}</div>)}
                        </td>
                      )
                    })}
                  </tr>
                  <tr className="border-b border-gold/10">
                    <td className="text-[var(--text-muted)] text-[11px] py-1.5 text-left">{T(lang, '長生', 'Stage')}</td>
                    {tableColumns.map(({ label, data: p }, ci) => {
                      const isAux = ci < palaceCount
                      return (
                        <td
                          key={label}
                          className={`${isAux ? 'text-[10.5px] text-[var(--text-muted)] opacity-80' : 'text-xs text-[var(--text-secondary)]'} py-1.5 ${label === '日柱' ? 'bg-gold/[0.06]' : ''}${ci === palaceCount - 1 ? ' border-r border-gold/25 pr-2.5' : ''}${ci === palaceCount && palaceCount > 0 ? ' pl-2.5' : ''}`}
                        >
                          {p?.changSheng || ''}
                        </td>
                      )
                    })}
                  </tr>
                  <tr className="border-b border-gold/10">
                    <td className="text-[var(--text-muted)] text-[11px] py-1.5 text-left">{T(lang, '納音', 'Nayin')}</td>
                    {tableColumns.map(({ label, data: p }, ci) => {
                      const isAux = ci < palaceCount
                      return (
                        <td
                          key={label}
                          className={`${isAux ? 'text-[10.5px] text-[var(--text-muted)] opacity-80' : 'text-xs text-[var(--text-secondary)]'} py-1.5 ${label === '日柱' ? 'bg-gold/[0.06]' : ''}${ci === palaceCount - 1 ? ' border-r border-gold/25 pr-2.5' : ''}${ci === palaceCount && palaceCount > 0 ? ' pl-2.5' : ''}`}
                        >
                          {p?.nayin || ''}
                        </td>
                      )
                    })}
                  </tr>
                  <tr className={allPillarShenSha ? 'border-b border-gold/10' : ''}>
                    <td className="text-[var(--text-muted)] text-[11px] py-1.5 text-left">{T(lang, '空亡', 'Void')}</td>
                    {tableColumns.map(({ label, data: p }, ci) => {
                      const isAux = ci < palaceCount
                      return (
                        <td
                          key={label}
                          className={`${isAux ? 'text-[10.5px] text-[var(--text-muted)] opacity-80' : 'text-xs text-[var(--text-secondary)]'} py-1.5 ${label === '日柱' ? 'bg-gold/[0.06]' : ''}${ci === palaceCount - 1 ? ' border-r border-gold/25 pr-2.5' : ''}${ci === palaceCount && palaceCount > 0 ? ' pl-2.5' : ''}`}
                        >
                          {(p?.kongWang || []).join('')}
                        </td>
                      )
                    })}
                  </tr>
                  {allPillarShenSha && (
                    <tr>
                      <td className="text-[var(--text-muted)] text-[11px] py-2 align-top text-left">{T(lang, '神煞', 'Spirits')}</td>
                      {tableColumns.map(({ label, data: p }, ci) => {
                        const ss = p?.shenSha || []
                        const isAux = ci < palaceCount
                        const tooltipAlign = ci >= tableColumns.length - 2
                          ? 'right-0'
                          : ci === 0
                          ? 'left-0'
                          : 'left-1/2 -translate-x-1/2'
                        return (
                          <td
                            key={label}
                            className={`py-2 px-0.5 align-top ${label === '日柱' ? 'bg-gold/[0.06] rounded-b-lg' : ''}${ci === palaceCount - 1 ? ' border-r border-gold/25 pr-2.5' : ''}${ci === palaceCount && palaceCount > 0 ? ' pl-2.5' : ''}`}
                          >
                            <div className="flex flex-col items-center gap-1">
                              {ss.length > 0 ? ss.map((s: ShenShaEntry, i: number) => (
                                <span
                                  key={i}
                                  title={s.description}
                                  className={`group relative px-1.5 py-0.5 rounded border border-gold/25 bg-gold/10 text-amber-800 dark:text-amber-200 ${isAux ? 'text-[9.5px] opacity-80' : 'text-[10.5px]'} cursor-default leading-none whitespace-nowrap`}
                                >
                                  {s.name}
                                  <span className={`hidden group-hover:block absolute bottom-full ${tooltipAlign} mb-1 px-2.5 py-1.5 bg-[var(--bg-surface)] border border-gold/30 rounded text-[var(--text-secondary)] text-[10px] leading-snug w-max max-w-[180px] whitespace-normal text-left pointer-events-none z-50 shadow-md`}>
                                    {s.description}
                                  </span>
                                </span>
                              )) : <span className="text-[var(--text-muted)] text-[11px] opacity-60">—</span>}
                            </div>
                          </td>
                        )
                      })}
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* ═══ FORMATION BADGE + DAY MASTER ═══ (Integrated zone inside main chart card) */}
          <div className="pt-2 grid grid-cols-1 md:grid-cols-12 gap-5 items-start">
            {/* Day Master Emblem + Lucky/Avoid Five-Element Pills */}
            <div className="md:col-span-4 flex md:flex-col items-center justify-between md:justify-center gap-3 md:text-center p-3.5 rounded-xl bg-[var(--accent-bg)] border border-gold/15">
              <div className="flex md:flex-col items-center gap-3 md:gap-1.5">
                <div className={`w-14 h-14 shrink-0 rounded-2xl flex items-center justify-center text-3xl font-serif font-bold leading-none border ${ELEMENT_PILL[d.dayMaster?.element || ''] || 'border-gold/25 bg-gold/10 text-gold'}`}>
                  {d.dayMaster?.stem}
                </div>
                <div>
                  <div className={`inline-flex items-center gap-1 text-xs font-medium ${elClr[d.dayMaster?.element || ''] || 'text-gold'}`}>
                    <FiveElementIcon element={d.dayMaster?.element} size={13} />
                    <span>{d.dayMaster?.yinYang || ''}{d.dayMaster?.element}{T(lang, '日主', '')}</span>
                  </div>
                  {(d.dayMaster?.strengthLabel || d.dayMaster?.strength) && (
                    <div className="mt-1">
                      <span className="px-2.5 py-0.5 rounded-full bg-gold/10 border border-gold/25 text-amber-800 dark:text-amber-200 text-[11px] whitespace-nowrap">
                        {d.dayMaster?.strengthLabel || d.dayMaster?.strength}
                      </span>
                    </div>
                  )}
                </div>
              </div>

              <div className="text-right md:text-center space-y-1.5 md:pt-2.5 md:mt-1 md:border-t md:border-gold/15 md:w-full">
                {(d.luckyElements || []).length > 0 && (
                  <div className="flex items-center justify-end md:justify-center gap-1.5 flex-wrap">
                    <span className="text-[var(--text-muted)] text-[11px]">{T(lang, '喜', 'Lucky')}</span>
                    {(d.luckyElements || []).map(el => (
                      <span key={el} className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-xs font-medium ${ELEMENT_PILL[el] || 'border-gold/25 text-gold'}`}>
                        <FiveElementIcon element={el} size={12} />
                        <span>{el}</span>
                      </span>
                    ))}
                  </div>
                )}
                {(d.avoidElements || []).length > 0 && (
                  <div className="flex items-center justify-end md:justify-center gap-1.5 flex-wrap">
                    <span className="text-[var(--text-muted)] text-[11px]">{T(lang, '忌', 'Avoid')}</span>
                    {(d.avoidElements || []).map(el => (
                      <span key={el} className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-xs font-medium ${ELEMENT_PILL[el] || 'border-rose-700/25 text-rose-700 dark:text-rose-400'}`}>
                        <FiveElementIcon element={el} size={12} />
                        <span>{el}</span>
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Formation + Seasonal Note + Five Elements Bars WITH Icons */}
            <div className="md:col-span-8 space-y-3.5 min-w-0">
              {(d.formation || d.seasonalNote) && (
                <div className="space-y-1.5">
                  {d.formation && (
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-serif text-sm font-semibold text-gold">{d.formation.name}</span>
                    </div>
                  )}
                  {d.formation?.analysis && (
                    <p className="text-[var(--text-secondary)] text-xs leading-relaxed break-words">
                      {d.formation.analysis}
                    </p>
                  )}
                  {d.seasonalNote && (
                    <p className="text-[var(--text-muted)] text-xs italic leading-relaxed break-words">
                      {d.seasonalNote}
                    </p>
                  )}
                </div>
              )}

              <div className="space-y-2">
                {feEntries.map(([el, count]) => (
                  <div key={el} className="flex items-center gap-2.5 text-xs">
                    <span className={`inline-flex items-center gap-1.5 w-11 font-medium flex-shrink-0 ${elClr[el] || ''}`}>
                      <FiveElementIcon element={el} size={13} />
                      <span>{el}</span>
                    </span>
                    <div className="flex-1 bg-gold/15 rounded-full h-2 min-w-0 overflow-hidden">
                      <div className={`h-full rounded-full ${elBar[el] || 'bg-gold'}`} style={{ width: `${(count / feMax) * 100}%` }} />
                    </div>
                    <span className="text-[var(--text-primary)] font-mono text-xs w-8 text-right">{count}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Branch Relationships & Xiao Yun (Clean footer inside main chart card) */}
          {((br && (br.clashes.length > 0 || br.combines.length > 0 || br.harms.length > 0 || br.punishments.length > 0 || (br.triCombines?.length ?? 0) > 0 || (br.threeWayMeets?.length ?? 0) > 0)) || (d.xiaoYun && d.xiaoYun.length > 0)) && (
            <div className="pt-2 grid grid-cols-1 md:grid-cols-2 gap-5 text-xs">
              {br && (br.clashes.length > 0 || br.combines.length > 0 || br.harms.length > 0 || br.punishments.length > 0 || (br.triCombines?.length ?? 0) > 0 || (br.threeWayMeets?.length ?? 0) > 0) && (
                <div>
                  <h3 className="text-gold font-serif text-xs font-medium mb-2">{T(lang, '地支關係', 'Branch Relationships')}</h3>
                  <div className="flex flex-wrap gap-1.5">
                    {br.clashes.map((c, i) => {
                      const p1 = T(lang, c.pillar1 === 'year' ? '年' : c.pillar1 === 'month' ? '月' : c.pillar1 === 'day' ? '日' : '時', c.pillar1)
                      const p2 = T(lang, c.pillar2 === 'year' ? '年' : c.pillar2 === 'month' ? '月' : c.pillar2 === 'day' ? '日' : '時', c.pillar2)
                      return (
                        <span key={`clash-${i}`} className="px-2 py-0.5 rounded-md border border-rose-700/25 dark:border-rose-400/30 bg-rose-700/10 dark:bg-rose-400/10 text-rose-800 dark:text-rose-300 text-[11px]">
                          {p1}{c.branch1} ⇄ {p2}{c.branch2} · {T(lang, '沖', 'Clash')}
                        </span>
                      )
                    })}
                    {br.combines.map((c, i) => {
                      const p1 = T(lang, c.pillar1 === 'year' ? '年' : c.pillar1 === 'month' ? '月' : c.pillar1 === 'day' ? '日' : '時', c.pillar1)
                      const p2 = T(lang, c.pillar2 === 'year' ? '年' : c.pillar2 === 'month' ? '月' : c.pillar2 === 'day' ? '日' : '時', c.pillar2)
                      return (
                        <span key={`combine-${i}`} className="px-2 py-0.5 rounded-md border border-emerald-700/25 dark:border-emerald-400/30 bg-emerald-700/10 dark:bg-emerald-400/10 text-emerald-800 dark:text-emerald-300 text-[11px]">
                          {p1}{c.branch1} ⇄ {p2}{c.branch2} · {T(lang, '合', 'Combine')} → {c.result}
                        </span>
                      )
                    })}
                    {br.harms.map((h, i) => (
                      <span key={`harm-${i}`} className="px-2 py-0.5 rounded-md border border-amber-700/25 dark:border-amber-400/30 bg-amber-700/10 dark:bg-amber-400/10 text-amber-800 dark:text-amber-300 text-[11px]">
                        {h.branch1}{h.branch2} {T(lang, '害', 'Harm')}
                      </span>
                    ))}
                    {br.punishments.map((p, i) => (
                      <span key={`punish-${i}`} className="px-2 py-0.5 rounded-md border border-rose-700/25 dark:border-rose-400/30 bg-rose-700/10 dark:bg-rose-400/10 text-rose-800 dark:text-rose-300 text-[11px]">
                        {p.branches.join('')} {T(lang, '刑', 'Punish')} ({p.type})
                      </span>
                    ))}
                    {br.triCombines?.map((t, i) => (
                      <span key={`tricombine-${i}`} className="px-2 py-0.5 rounded-md border border-teal-700/25 dark:border-teal-400/30 bg-teal-700/10 dark:bg-teal-400/10 text-teal-800 dark:text-teal-300 text-[11px]">
                        {t.branches.join('')} {T(lang, t.kind === 'full' ? '三合' : t.kind === 'half' ? '半三合' : '拱合', t.kind === 'full' ? 'Tri-Combine' : t.kind === 'half' ? 'Half Tri' : 'Gong')} → {t.element}
                      </span>
                    ))}
                    {br.threeWayMeets?.map((t, i) => (
                      <span key={`trimeet-${i}`} className="px-2 py-0.5 rounded-md border border-sky-700/25 dark:border-sky-400/30 bg-sky-700/10 dark:bg-sky-400/10 text-sky-800 dark:text-sky-300 text-[11px]">
                        {t.branches.join('')} {T(lang, t.kind === 'full' ? '三會' : '半會', t.kind === 'full' ? 'Tri-Meet' : 'Half Meet')} → {t.direction}{t.element}
                      </span>
                    ))}
                  </div>
                  {d.branchAnalysis && (
                    <p className="mt-2 text-[var(--text-secondary)] text-xs leading-relaxed">{d.branchAnalysis}</p>
                  )}
                </div>
              )}

              {d.xiaoYun && d.xiaoYun.length > 0 && (
                <div>
                  <h3 className="text-gold font-serif text-xs font-medium mb-2">{T(lang, '小運（起運前）', 'Xiao Yun')}</h3>
                  <div className="flex flex-wrap gap-1.5">
                    {d.xiaoYun.map((xy, i) => (
                      <div key={i} className="px-2.5 py-1 rounded-lg border border-gold/15 bg-[var(--accent-bg)] text-center">
                        <div className="text-[var(--text-muted)] text-[10px]">{xy.age}{T(lang, '歲', '')}</div>
                        <div className="text-sm font-serif font-semibold">
                          <span className={elClr[charElement(xy.stem)] || ''}>{xy.stem}</span>
                          <span className={elClr[charElement(xy.branch)] || ''}>{xy.branch}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* ═══ OVERVIEW — main text, NOT a drawer ═══
          Overview is the lede of the reading; it's always-visible main
          prose, not collapsible. Other sections (career/marriage/...) are
          drawers below. During streaming this block also shows the
          typing-dot + blur placeholder. */}
      {!isPaipan && (() => {
        const overview = d.sections?.overview
        const hasContent = typeof overview === 'string' && overview.trim().length > 0
        return (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.04 }}
            className={`pt-1 pb-4 transition-all duration-500 ${streaming && !hasContent ? 'blur-[6px] opacity-60 select-none' : ''}`}
          >
            <h3 className="font-serif text-base font-medium text-[var(--text-primary)] mb-2 flex items-center gap-2">
              <span className="text-gold"><BaZiIcon size={17} /></span>
              <span>{T(lang, '總覽', 'Overview')}</span>
              {streaming && !hasContent && (
                <span className="inline-flex gap-0.5 ml-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-gold/60 animate-[dotPulseV2_1.4s_ease_infinite]" />
                  <span className="w-1.5 h-1.5 rounded-full bg-gold/60 animate-[dotPulseV2_1.4s_ease_0.2s_infinite]" />
                  <span className="w-1.5 h-1.5 rounded-full bg-gold/60 animate-[dotPulseV2_1.4s_ease_0.4s_infinite]" />
                </span>
              )}
            </h3>
            <div className="text-[var(--text-secondary)] text-[15px] leading-[1.72] ziwei-markdown break-words">
              {hasContent ? (
                <ReactMarkdown remarkPlugins={[remarkGfm]}>{overview}</ReactMarkdown>
              ) : streaming ? (
                <p className="text-[var(--text-muted)] leading-relaxed">
                  {T(lang,
                    '此段正在由玄機大師撰寫，將根據命盤結構性數據進行深度分析，請稍候片刻…',
                    'This section is being composed by Master Xuanji based on your chart data…')}
                </p>
              ) : (
                <span className="text-[var(--text-muted)] text-sm">
                  {T(lang, '暫無內容', 'No content')}
                </span>
              )}
            </div>
          </motion.div>
        )
      })()}

      {/* ═══ OTHER SECTIONS — Plan A 2-Column Editorial Matrix (雙欄分宮矩陣) ═══ */}
      {!isPaipan && (
        <EditorialSectionMatrix
          streaming={streaming}
          items={sectionsList
            .filter(s => s.key !== 'overview')
            .map((s) => ({
              key: s.key,
              icon: s.icon,
              title: T(lang, s.label, s.en),
              subtitle: d.sectionSummaries?.[s.key as keyof (typeof d.sectionSummaries & object)],
              content: d.sections?.[s.key as keyof typeof d.sections],
            }))}
        />
      )}
      <style jsx global>{`
        @keyframes dotPulseV2 {
          0%, 80%, 100% { opacity: 0.2; transform: scale(0.8); }
          40% { opacity: 1; transform: scale(1); }
        }
      `}</style>

      {/* ═══ KEY PREDICTIONS ═══ */}
      <StreamingKeyPredictions predictions={d.keyPredictions} streaming={streaming} delay={0.1} />

      {/* ═══ KEY ADVICE (Lucky Colors & Directions moved to title PersonInfoHeader) ═══ */}
      <StreamingKeyAdvice items={d.keyAdvice} streaming={streaming} delay={0.1} />

      {/* ═══ DA YUN & 10-YEAR ANNUAL FORTUNE ═══ */}
      {d.daYun && d.daYun.length > 0 && (() => {
        const activeDaYun = d.daYun[selectedDaYunIndex] || d.daYun[0]
        const activeDaYunAnalysis = d.daYunAnalysis?.[selectedDaYunIndex]
        const isDecadeUnlocked = isDaYunUnlocked(selectedDaYunIndex, unlockedDecades, freeDaYunLimit)
        const luckyEls = d.luckyElements || []
        const avoidEls = d.avoidElements || []
        const dayBranch = d.pillars?.day?.branch || ''
        const decadeYears = (d.liuNian || [])
          .filter((ln: LiuNianEntry) => activeDaYun && ln.year >= activeDaYun.startYear && ln.year <= activeDaYun.endYear)
          .map((ln: LiuNianEntry) => ({
            ...ln,
            isLucky: (luckyEls.length > 0 || avoidEls.length > 0)
              ? evaluateLiuNianLuck(ln.stem, ln.branch, luckyEls, avoidEls, activeDaYun, dayBranch)
              : ln.isLucky,
          }))

        return (
          <motion.section initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.08 }} className="pt-4">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3.5">
              <h3 className="font-serif text-lg font-medium text-[var(--text-primary)] flex flex-wrap items-baseline gap-2.5">
                <span className="inline-flex items-center gap-2">
                  <KeyPredictionIcon size={17} className="text-gold" />
                  <span>{T(lang, '大運', 'Da Yun')}</span>
                </span>
                {d.qiYun && (
                  <span className="text-[var(--text-muted)] text-xs font-normal">
                    {d.qiYun.direction} · {T(
                      lang,
                      `虛歲${d.daYun?.[0]?.startAge}起運（實歲${d.qiYun.startAgeLabel}）`,
                      `starts 虛歲 ${d.daYun?.[0]?.startAge} (≈${d.qiYun.startAgeLabel})`,
                    )}
                  </span>
                )}
              </h3>
            </div>

            <div className="oriental-sanctuary-card p-5 sm:p-7 space-y-5">
              {/* Horizontal DaYun Selection Strip — stretches evenly across full width with overflow scroll safety */}
              <div className="flex gap-2.5 overflow-x-auto scrollbar-hide -mx-2 px-2 py-3">
                {d.daYun.map((dy, i) => {
                  const currentYear = new Date().getFullYear()
                  const isCurrent = currentYear >= dy.startYear && currentYear <= dy.endYear
                  const isSelected = i === selectedDaYunIndex
                  const isUnlocked = isDaYunUnlocked(i, unlockedDecades, freeDaYunLimit)
                  const hasDecadeFortunes = Boolean(detailedFortunes[`decade_${i}`]?.length)

                  return (
                    <button
                      key={i}
                      type="button"
                      onClick={() => {
                        setSelectedDaYunIndex(i)
                        setActiveLiuNianYear(null)
                      }}
                      className={`flex-1 min-w-[4.75rem] px-2 py-2.5 rounded-xl border text-center transition-all relative cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-gold/80 focus-visible:ring-offset-1 focus-visible:ring-offset-[var(--bg-surface)] ${
                        isSelected
                          ? 'border-gold ring-2 ring-gold/60 bg-gold/20 shadow-md scale-105 z-10'
                          : isCurrent
                          ? 'border-gold/60 ring-1 ring-gold/40 bg-gold/10 hover:bg-gold/15'
                          : 'border-gold/20 bg-[var(--accent-bg)] hover:border-gold/40'
                      }`}
                    >
                      {hasDecadeFortunes && (
                        <span
                          className="absolute top-1.5 right-1.5 w-1.5 h-1.5 rounded-full bg-gold"
                          title={T(lang, '已推演十年流年', '10-year fortunes channeled')}
                        />
                      )}
                      <div className={`text-[11px] leading-tight ${isSelected || isCurrent ? 'text-gold' : 'text-[var(--text-muted)]'}`}>
                        {dy.startAge}-{dy.endAge}{T(lang, '歲', '')}
                      </div>
                      <div className="text-lg font-serif font-bold my-1 leading-none tracking-wide">
                        <span className={elClr[charElement(dy.stem)] || ''}>{dy.stem}</span>
                        <span className={elClr[charElement(dy.branch)] || ''}>{dy.branch}</span>
                      </div>
                      <div className="text-[var(--text-muted)] text-[11px] flex items-center justify-center gap-1 mt-1.5 leading-none">
                        <span>{dy.startYear}</span>
                        {i < freeDaYunLimit ? (
                          <span className="text-[10px] text-emerald-700 dark:text-emerald-400 font-medium">免</span>
                        ) : isUnlocked ? (
                          <span className="inline-flex items-center justify-center text-gold"><UnlockSealIcon size={11} color="#d4a853" /></span>
                        ) : (
                          <span className="inline-flex items-center justify-center text-amber-700 dark:text-amber-300"><LockSealIcon size={10} color="#e5c07b" /></span>
                        )}
                      </div>
                    </button>
                  )
                })}
              </div>

              {/* ═══ INTERACTIVE DECADE CONTAINER (Full-Width Vertical Flow) ═══ */}
              {activeDaYun && (
                <div className="pt-1 space-y-5">
                  {/* Decade Header Banner */}
                  <div className="flex flex-wrap items-baseline gap-2.5">
                    <span className="text-base sm:text-lg font-serif font-semibold text-[var(--text-primary)]">
                      {T(lang, `第 ${selectedDaYunIndex + 1} 步大運：`, `Decade ${selectedDaYunIndex + 1}: `)}
                      <span className={elClr[charElement(activeDaYun.stem)] || ''}>{activeDaYun.stem}</span>
                      <span className={elClr[charElement(activeDaYun.branch)] || ''}>{activeDaYun.branch}</span>
                    </span>
                    <span className="text-xs sm:text-[13px] text-[var(--text-muted)]">
                      {activeDaYun.nayin} · {activeDaYun.startYear}–{activeDaYun.endYear}年（{activeDaYun.startAge}–{activeDaYun.endAge}{T(lang, '歲', '')}）
                    </span>
                  </div>

                  {/* Full-Width Decade Overview (Upgraded 14–15px typography, airy leading) */}
                  <div className="space-y-3">
                    {activeDaYunAnalysis?.theme ? (
                      <p className="text-[var(--text-primary)] text-[15px] leading-[1.8]">
                        {activeDaYunAnalysis.theme}
                      </p>
                    ) : (
                      <p className="text-[var(--text-secondary)] text-[15px] leading-[1.8]">
                        {T(
                          lang,
                          `此步大運逢「${activeDaYun.stem}${activeDaYun.branch}」主事，納音屬${activeDaYun.nayin}，管轄十年人生格局氣數，引動五行生克流通。`,
                          `Under ${activeDaYun.stem}${activeDaYun.branch} (${activeDaYun.nayin}), governing 10 years of personal transformation.`
                        )}
                      </p>
                    )}
                    {activeDaYunAnalysis?.interactions && (
                      <p className="text-[var(--text-secondary)] text-[14px] leading-[1.78]">
                        <span className="text-gold font-medium">{T(lang, '歲運生克：', 'Interactions: ')}</span>
                        {activeDaYunAnalysis.interactions}
                      </p>
                    )}
                    {activeDaYunAnalysis?.keyYears && activeDaYunAnalysis.keyYears.length > 0 && (
                      <div className="space-y-1.5 text-[14px] leading-[1.75]">
                        <div className="text-[var(--text-muted)] text-xs font-medium">
                          {T(lang, '關鍵注意年份：', 'Key Attention Years:')}
                        </div>
                        {activeDaYunAnalysis.keyYears.map((ky, j) => (
                          <div key={j} className="flex gap-2 items-baseline">
                            <span className="text-gold text-[13px] font-mono font-medium flex-shrink-0">{ky.year}</span>
                            <span className="text-[var(--text-primary)] text-[13.5px] font-serif flex-shrink-0">{ky.ganZhi}</span>
                            <span className="text-[var(--text-secondary)]">{ky.event}</span>
                          </div>
                        ))}
                      </div>
                    )}
                    {activeDaYunAnalysis?.advice && (
                      <div className="pl-3.5 py-1 border-l-2 border-gold text-[var(--text-primary)] text-[14px] leading-[1.78]">
                        {activeDaYunAnalysis.advice}
                      </div>
                    )}
                  </div>

                  {/* ═══ 10-YEAR ANNUAL FORTUNE FOR THIS DECADE ═══ */}
                  <div className="pt-3 space-y-3.5">
                    {/* 10-Year Section Subheader Bar: Single Entry Point for Generating 10-Year Fortunes */}
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-sm font-serif text-gold font-medium flex items-center gap-1.5">
                        <ScrollIcon size={14} className="text-gold flex-shrink-0" />
                        <span>{T(lang, '流年', 'Annual')}</span>
                      </span>
                      <div className="flex items-center gap-2">
                        {detailedFortunes[`decade_${selectedDaYunIndex}`] ? (
                          <button
                            type="button"
                            onClick={() => handleGenerateAnnualFortune(selectedDaYunIndex, activeDaYun, true)}
                            disabled={generatingDecade === selectedDaYunIndex}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs text-[var(--text-muted)] hover:text-gold border border-gold/20 hover:border-gold/40 flex-shrink-0 whitespace-nowrap transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-gold/80"
                            title={T(lang, '重新調用大模型推演本十年流年', 'Re-channel 10-year annual fortunes')}
                          >
                            <RefreshIcon size={11} />
                            <span>{T(lang, '重新推演', 'Re-channel')}</span>
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleGenerateAnnualFortune(selectedDaYunIndex, activeDaYun)}
                            disabled={generatingDecade === selectedDaYunIndex}
                            className="group px-3.5 py-1.5 rounded-lg bg-[#2d1f0e] text-[#faf8f0] dark:bg-[#e0b865] dark:text-[#181105] hover:opacity-90 active:scale-[0.99] transition-all text-xs font-serif font-medium inline-flex items-center gap-1.5 flex-shrink-0 cursor-pointer disabled:opacity-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-gold/80 focus-visible:ring-offset-1 focus-visible:ring-offset-[var(--bg-surface)]"
                          >
                            {generatingDecade === selectedDaYunIndex ? (
                              <span className="flex items-center gap-1.5">
                                <span className="w-2.5 h-2.5 border-2 border-current border-t-transparent rounded-full animate-spin" />
                                <span>{T(lang, '推演中…', 'Channeling…')}</span>
                              </span>
                            ) : (
                              <>
                                <SparkleIcon size={12} color="currentColor" className="transition-transform duration-300 group-hover:rotate-12 flex-shrink-0" />
                                <span>{T(lang, '推演流年', 'Channel')}</span>
                                <span className="opacity-75 text-[11px] font-sans font-normal whitespace-nowrap">
                                  · {isDecadeUnlocked
                                    ? T(lang, '免費', 'Free')
                                    : T(lang, `${unlockCost} 機緣`, `${unlockCost} pt`)}
                                </span>
                              </>
                            )}
                          </button>
                        )}
                      </div>
                    </div>

                    {/* 10-Year Buttons Grid (10 columns in one row on sm+, 5x2 on mobile) */}
                    <div className="grid grid-cols-5 sm:grid-cols-10 gap-1.5 py-3 px-1.5">
                      {decadeYears.map((ln: LiuNianEntry) => {
                        const isCurrentYear = ln.year === new Date().getFullYear()
                        const isSelectedYear = activeLiuNianYear === ln.year
                        const luckyBadge = ln.isLucky === true ? LUCK_TAG_CLASS.good : ln.isLucky === false ? LUCK_TAG_CLASS.bad : LUCK_TAG_CLASS.neutral
                        const hasAiFortune = Boolean(detailedFortunes[`decade_${selectedDaYunIndex}`]?.some(f => f.year === ln.year))

                        return (
                          <button
                            key={ln.year}
                            type="button"
                            onClick={() => setActiveLiuNianYear(isSelectedYear ? null : ln.year)}
                            className={`py-2.5 px-1 rounded-xl border text-center transition-all relative cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-gold/80 focus-visible:ring-offset-1 focus-visible:ring-offset-[var(--bg-surface)] ${
                              isSelectedYear
                                ? 'border-gold ring-2 ring-gold bg-gold/25 shadow-md scale-105 z-10'
                                : isCurrentYear
                                ? 'border-gold/60 bg-gold/10'
                                : 'border-gold/15 hover:border-gold/35 bg-gold/5'
                            }`}
                          >
                            {hasAiFortune && (
                              <span className="absolute top-1.5 right-1.5 w-1.5 h-1.5 rounded-full bg-gold" title="精批已就緒" />
                            )}
                            <div className={`text-[11px] leading-tight ${isSelectedYear ? 'text-gold' : 'text-[var(--text-muted)]'}`}>{ln.year}</div>
                            <div className="text-[15px] font-serif font-bold my-1 leading-none">
                              <span className={elClr[charElement(ln.stem)] || ''}>{ln.stem}</span>
                              <span className={elClr[charElement(ln.branch)] || ''}>{ln.branch}</span>
                            </div>
                            <div className="text-[11px] text-[var(--text-muted)] truncate leading-tight">{ln.tenGod}</div>
                            <div className="mt-1.5">
                              <span className={`inline-block text-[10px] font-medium px-2 py-0.5 rounded-full border leading-none ${luckyBadge}`}>
                                {ln.isLucky === true ? '喜' : ln.isLucky === false ? '忌' : '平'}
                              </span>
                            </div>
                          </button>
                        )
                      })}
                    </div>

                    {/* Expanded Annual Prediction Panel — Plan A Unboxed Hairline 2×2 Matrix & 14px Typography */}
                    {activeLiuNianYear && (() => {
                      const ln = decadeYears.find((y: LiuNianEntry) => y.year === activeLiuNianYear)
                      if (!ln) return null
                      const decadeKey = `decade_${selectedDaYunIndex}`
                      const aiFortune = detailedFortunes[decadeKey]?.find(f => f.year === activeLiuNianYear)
                      const forecast = generateLiuNianAnalysis(d.dayMaster?.stem || '', ln, activeDaYun)
                      const quads = aiFortune
                        ? [
                            { key: 'career', icon: <CareerIcon size={14} className="text-gold" />, title: T(lang, '事業考運', 'Career & Study'), text: aiFortune.career },
                            { key: 'wealth', icon: <WealthIcon size={14} className="text-gold" />, title: T(lang, '財帛營謀', 'Wealth & Finance'), text: aiFortune.wealth },
                            { key: 'romance', icon: <MarriageIcon size={14} className="text-gold" />, title: T(lang, '姻緣人際', 'Love & Relationships'), text: aiFortune.romance },
                            { key: 'health', icon: <HealthIcon size={14} className="text-gold" />, title: T(lang, '健康氣血', 'Health & Wellness'), text: aiFortune.health },
                          ].filter(q => Boolean(q.text))
                        : []

                      return (
                        <div className="p-5 sm:p-6 rounded-2xl bg-[var(--accent-bg)] border border-gold/25 space-y-5 animate-fadeIn">
                          <div className="flex flex-wrap items-center justify-between gap-2 pb-1">
                            <div className="flex flex-wrap items-center gap-2.5">
                              <span className="text-gold font-serif font-semibold text-base sm:text-lg tracking-wide">
                                {ln.year}年（{ln.age}{T(lang, '歲', '')}）· {ln.stem}{ln.branch}
                              </span>
                              <span className="text-xs px-2 py-0.5 rounded-md bg-gold/15 text-gold font-medium">
                                {ln.tenGod}
                              </span>
                              <span className="text-xs text-[var(--text-muted)]">{ln.nayin}</span>
                              {!aiFortune && (
                                <span className="text-xs px-2 py-0.5 rounded-full bg-gold/10 border border-gold/20 text-gold">
                                  {T(lang, '基礎運勢', 'Basic')}
                                </span>
                              )}
                            </div>
                            <button
                              type="button"
                              onClick={() => setActiveLiuNianYear(null)}
                              className="text-xs text-[var(--text-muted)] hover:text-gold p-1.5 rounded-lg cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-gold/80"
                              aria-label={T(lang, '收起流年詳情', 'Close year detail')}
                            >
                              <CloseIcon size={14} />
                            </button>
                          </div>

                          {aiFortune ? (
                            /* ═══ FULL AI-CHANNELED ANNUAL FORTUNE (Unboxed Hairline Typography) ═══ */
                            <div className="space-y-6">
                              {/* Theme & Overall Fortune */}
                              <div className="space-y-2">
                                {aiFortune.theme && (
                                  <div className="text-[var(--text-primary)] font-serif font-medium text-[15px] flex items-center gap-1.5">
                                    <SparkleIcon size={14} className="text-gold flex-shrink-0" />
                                    <span>{aiFortune.theme}</span>
                                  </div>
                                )}
                                <p className="text-[var(--text-secondary)] text-[14.5px] leading-[1.82]">
                                  {aiFortune.fortune}
                                </p>
                              </div>

                              {/* 4 Pillars of Life: Hairline 2×2 Matrix (Zero nested inner boxes!) */}
                              {quads.length > 0 && (
                                <div className="grid grid-cols-1 md:grid-cols-2 border-b border-gold/15">
                                  {quads.map((q, qIdx) => {
                                    const isFull = quads.length % 2 === 1 && qIdx === quads.length - 1
                                    const colCls = isFull
                                      ? 'md:col-span-2'
                                      : qIdx % 2 === 0
                                      ? 'md:border-r md:border-gold/15 md:pr-6'
                                      : 'md:pl-6'
                                    return (
                                      <div key={q.key} className={`py-3.5 border-t border-gold/15 space-y-1.5 ${colCls}`}>
                                        <div className="text-gold font-serif font-medium flex items-center gap-1.5 text-sm">
                                          {q.icon}
                                          <span>{q.title}</span>
                                        </div>
                                        <p className="text-[var(--text-secondary)] text-[14px] leading-[1.78]">{q.text}</p>
                                      </div>
                                    )
                                  })}
                                </div>
                              )}

                              {/* Interactions & Advice */}
                              {(aiFortune.interaction || aiFortune.advice) && (
                                <div className="space-y-3 text-[14px] leading-[1.78]">
                                  {aiFortune.interaction && (
                                    <p className="text-[var(--text-secondary)]">
                                      <span className="text-gold font-medium mr-1">{T(lang, '歲運生克：', 'Interactions: ')}</span>
                                      {aiFortune.interaction}
                                    </p>
                                  )}
                                  {aiFortune.advice && (
                                    <div className="pl-3.5 py-1 border-l-2 border-gold text-[var(--text-primary)]">
                                      {aiFortune.advice}
                                    </div>
                                  )}
                                </div>
                              )}
                            </div>
                          ) : (
                            /* ═══ RULE-BASED FALLBACK (Clean 14px Editorial Layout) ═══ */
                            <div className="space-y-3 text-[14px] leading-[1.78]">
                              <p className="text-[var(--text-secondary)]">
                                <span className="text-gold font-medium mr-1">{T(lang, '年度重點：', 'Focus: ')}</span>
                                {forecast.focus}
                              </p>
                              <p className="text-[var(--text-secondary)]">
                                <span className="text-gold font-medium mr-1">{T(lang, '歲運生克：', 'Interaction: ')}</span>
                                {forecast.stemBranchInteraction}
                              </p>
                              <p className="text-[var(--text-secondary)]">{forecast.forecast}</p>
                              {forecast.advice && (
                                <div className="pl-3.5 py-1 border-l-2 border-gold text-[var(--text-primary)]">
                                  {forecast.advice}
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      )
                    })()}
                  </div>
                </div>
              )}
            </div>
          </motion.section>
        )
      })()}

      {/* ═══ XUANJI Q&A ═══ (only once streaming done + 3 auto questions ready) */}
      {!isPaipan && qaReady && <XuanjiChatCard readingResult={rawResult || ''} readingType="bazi" readingId={readingId} isShared={isShared} chatMessages={chatMessages} delay={0.12} />}
    </div>
  )
}
