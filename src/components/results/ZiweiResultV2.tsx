'use client'

import { useState, useEffect, useMemo } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import toast from 'react-hot-toast'
import { useLang } from '../LanguageContext'
import XuanjiChatCard from './XuanjiChatCard'
import EditorialSectionMatrix from './EditorialSectionMatrix'
import StreamingKeyPredictions from './StreamingKeyPredictions'
import StreamingKeyAdvice from './StreamingKeyAdvice'
import { ELEMENT_TEXT, LUCK_TAG_CLASS } from './resultTheme'
import type { DivinationResultProps, AnnualFortuneYear, DetailedAnnualFortunesMap } from '@/types/divination'
import { T } from '@/lib/i18n'
import { isDaYunUnlocked, FREE_DAYUN_LIMIT } from '@/lib/baziCalculator'
import {
  ZiWeiIcon,
  PersonalityIcon,
  CareerIcon,
  MarriageIcon,
  WealthIcon,
  HealthIcon,
  FamilyIcon,
  KeyPredictionIcon,
  SparkleIcon,
  ScrollIcon,
  LockSealIcon,
  UnlockSealIcon,
  CloseIcon,
  RefreshIcon,
} from '@/components/DivinationIcons'

// Reuse color maps from V1
const STEM_ELEMENT_MAP: Record<string, string> = {
  '甲': '木', '乙': '木', '丙': '火', '丁': '火', '戊': '土',
  '己': '土', '庚': '金', '辛': '金', '壬': '水', '癸': '水',
}
const charElement = (ch: string): string => STEM_ELEMENT_MAP[ch] || ''
const elClr = ELEMENT_TEXT

const ZW_BRANCH_ORDER = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥']
const ZW_CENTER_ANCHORS: Record<string, [number, number]> = {
  巳: [4, 4],     午: [66, 2],   未: [134, 2],  申: [196, 4],
  辰: [2, 66],                                  酉: [198, 66],
  卯: [2, 134],                                 戌: [198, 134],
  寅: [4, 196],   丑: [66, 198], 子: [134, 198], 亥: [196, 196],
}

function getSanFangSiZheng(branch: string | null) {
  if (!branch) return { self: '', opp: '', tri1: '', tri2: '' }
  const idx = ZW_BRANCH_ORDER.indexOf(branch)
  if (idx < 0) return { self: branch, opp: '', tri1: '', tri2: '' }
  return {
    self: branch,
    opp: ZW_BRANCH_ORDER[(idx + 6) % 12],
    tri1: ZW_BRANCH_ORDER[(idx + 4) % 12],
    tri2: ZW_BRANCH_ORDER[(idx + 8) % 12],
  }
}

const mutagenSealClass: Record<string, string> = {
  禄: 'bg-emerald-700/15 dark:bg-emerald-400/20 text-emerald-800 dark:text-emerald-300 border-emerald-700/30 dark:border-emerald-400/35',
  祿: 'bg-emerald-700/15 dark:bg-emerald-400/20 text-emerald-800 dark:text-emerald-300 border-emerald-700/30 dark:border-emerald-400/35',
  权: 'bg-sky-700/15 dark:bg-sky-400/20 text-sky-800 dark:text-sky-300 border-sky-700/30 dark:border-sky-400/35',
  權: 'bg-sky-700/15 dark:bg-sky-400/20 text-sky-800 dark:text-sky-300 border-sky-700/30 dark:border-sky-400/35',
  科: 'bg-amber-700/15 dark:bg-amber-400/20 text-amber-800 dark:text-amber-300 border-amber-700/30 dark:border-amber-400/35',
  忌: 'bg-rose-700/15 dark:bg-rose-400/20 text-rose-800 dark:text-rose-300 border-rose-700/30 dark:border-rose-400/35',
}

const mutagenColor: Record<string, string> = {
  '禄': 'text-emerald-600 dark:text-green-400',
  '权': 'text-blue-600 dark:text-blue-400',
  '科': 'text-amber-600 dark:text-yellow-400',
  '忌': 'text-rose-600 dark:text-red-400',
}

const brightnessColor: Record<string, string> = {
  '庙': 'text-amber-600 dark:text-yellow-300',
  '旺': 'text-emerald-600 dark:text-green-300',
  '得': 'text-blue-600 dark:text-blue-300',
  '利': 'text-cyan-600 dark:text-cyan-300',
  '平': 'text-[var(--text-secondary)]',
  '不': 'text-[var(--text-muted)]',
  '不得地': 'text-[var(--text-muted)]',
  '闲': 'text-[var(--text-muted)]',
  '陷': 'text-rose-600 dark:text-red-300',
}

const sectionsList = [
  { key: 'overview', label: '總覽', en: 'Overview', icon: <ZiWeiIcon size={16} /> },
  { key: 'personality', label: '性格', en: 'Personality', icon: <PersonalityIcon size={16} /> },
  { key: 'career', label: '事業', en: 'Career', icon: <CareerIcon size={16} /> },
  { key: 'marriage', label: '婚姻', en: 'Marriage', icon: <MarriageIcon size={16} /> },
  { key: 'wealth', label: '財運', en: 'Wealth', icon: <WealthIcon size={16} /> },
  { key: 'health', label: '健康', en: 'Health', icon: <HealthIcon size={16} /> },
  { key: 'family', label: '六親', en: 'Family', icon: <FamilyIcon size={16} /> },
]


// eslint-disable-next-line @typescript-eslint/no-explicit-any
type AnyData = Record<string, any>

export default function ZiweiResultV2({ data, isShared, rawResult, readingId, chatMessages, streaming }: DivinationResultProps) {
  const d = data as AnyData
  const { lang } = useLang()
  // Chart-only (排盤) reading: chart/palaces present but no LLM sections, so
  // hide the section drawers and the Q&A card.
  const isPaipan = Boolean((data as { paipanOnly?: boolean }).paipanOnly)
  // Reveal the Xuanji Q&A only after streaming completes (the 3 auto-generated
  // suggested questions are ready by then); hide it during streaming.
  const qaReady = !streaming

  const chart = d.ziweiChart || {}
  const formation = d.formation as { name: string; level: string; analysis: string } | undefined
  const daYunAnalysis = d.daYunAnalysis as AnyData[] | undefined
  const keyPredictions = d.keyPredictions as { age?: string; ageRange?: string; event: string; basis?: string; reason?: string }[] | undefined
  const liuNian = d.liuNian as { year: number; age: number; earthlyBranch: string; yearlyMutagen: string[]; huaLuPalace: string; huaJiPalace: string; isLucky: boolean | null }[] | undefined

  const [detailedFortunes, setDetailedFortunes] = useState<DetailedAnnualFortunesMap>(() => {
    return (d.detailedAnnualFortunes || {}) as DetailedAnnualFortunesMap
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

  const [generatingDecade, setGeneratingDecade] = useState<number | null>(null)
  const [activeDecadeYear, setActiveDecadeYear] = useState<{ decadeIdx: number; year: number } | null>(null)
  const [selectedBranch, setSelectedBranch] = useState<string | null>(() => {
    if (chart?.earthlyBranchOfSoulPalace) return chart.earthlyBranchOfSoulPalace
    const rawPalaces = d.palaces || chart?.palaces
    if (Array.isArray(rawPalaces)) {
      const life = rawPalaces.find((p: AnyData) => typeof p?.name === 'string' && p.name.includes('命'))
      if (life?.earthlyBranch) return life.earthlyBranch
    } else if (rawPalaces && typeof rawPalaces === 'object') {
      for (const [name, p] of Object.entries(rawPalaces as Record<string, AnyData>)) {
        if (name.includes('命') && p?.earthlyBranch) return p.earthlyBranch
      }
    }
    return null
  })

  // Build full 8-step 大限 list from deterministic decadalSiHua (or palace.decadal) merged with LLM daYunAnalysis
  const fullDaXianList: AnyData[] = useMemo(() => {
    const decadalFromRoot = Array.isArray(d.decadalSiHua) ? d.decadalSiHua : (Array.isArray(chart.decadalSiHua) ? chart.decadalSiHua : [])
    let baseDecades: { heavenlyStem: string; earthlyBranch: string; range: number[]; mutagen?: string[] }[] = decadalFromRoot
      .filter((dec: AnyData) => Array.isArray(dec?.range) && (dec.range[0] > 0 || dec.range[1] > 0))
      .sort((a: AnyData, b: AnyData) => a.range[0] - b.range[0])

    if (baseDecades.length === 0 && d.palaces) {
      const palaceList = Array.isArray(d.palaces) ? d.palaces : Object.values(d.palaces as Record<string, AnyData>)
      baseDecades = palaceList
        .filter((p: AnyData) => Array.isArray(p?.decadal?.range) && (p.decadal.range[0] > 0 || p.decadal.range[1] > 0))
        .map((p: AnyData) => ({
          heavenlyStem: p.decadal.heavenlyStem || '',
          earthlyBranch: p.decadal.earthlyBranch || p.earthlyBranch || '',
          range: p.decadal.range,
        }))
        .sort((a, b) => a.range[0] - b.range[0])
    }

    const analysisList = Array.isArray(daYunAnalysis) ? daYunAnalysis : []
    if (baseDecades.length === 0) return analysisList

    return baseDecades.slice(0, 8).map((dec, idx) => {
      const ageRange = `${dec.range[0]}-${dec.range[1]}`
      const matched = analysisList.find((a: AnyData) =>
        a?.ageRange === ageRange ||
        (a?.heavenlyStem === dec.heavenlyStem && a?.earthlyBranch === dec.earthlyBranch)
      ) || analysisList[idx] || {}
      return {
        ...matched,
        heavenlyStem: dec.heavenlyStem || matched.heavenlyStem || '',
        earthlyBranch: dec.earthlyBranch || matched.earthlyBranch || '',
        ageRange,
        startAge: dec.range[0],
        endAge: dec.range[1],
        mutagen: dec.mutagen,
      }
    })
  }, [d.decadalSiHua, chart.decadalSiHua, d.palaces, daYunAnalysis])

  const [selectedDaXianIndex, setSelectedDaXianIndex] = useState<number>(() => {
    const currentYear = new Date().getFullYear()
    const currentAge = (liuNian || []).find(l => l.year === currentYear)?.age
    if (!currentAge || fullDaXianList.length === 0) return 0
    const idx = fullDaXianList.findIndex((dy: AnyData) => {
      const [s, e] = (dy.ageRange || '').split('-').map((v: string) => parseInt(v.trim(), 10))
      return s && e && currentAge >= s && currentAge <= e
    })
    return idx >= 0 ? idx : 0
  })

  const GRID_POSITIONS = useMemo(() => [
    { row: 0, col: 0, branch: '巳' },
    { row: 0, col: 1, branch: '午' },
    { row: 0, col: 2, branch: '未' },
    { row: 0, col: 3, branch: '申' },
    { row: 1, col: 0, branch: '辰' },
    { row: 1, col: 3, branch: '酉' },
    { row: 2, col: 0, branch: '卯' },
    { row: 2, col: 3, branch: '戌' },
    { row: 3, col: 0, branch: '寅' },
    { row: 3, col: 1, branch: '丑' },
    { row: 3, col: 2, branch: '子' },
    { row: 3, col: 3, branch: '亥' },
  ], [])

  const branchToPalaceMap = useMemo(() => {
    const map: Record<string, { name: string; palace: AnyData }> = {}
    if (d.palaces) {
      if (Array.isArray(d.palaces)) {
        for (const p of d.palaces) {
          if (p?.earthlyBranch) map[p.earthlyBranch] = { name: p.name, palace: p }
        }
      } else {
        for (const [name, p] of Object.entries(d.palaces as Record<string, AnyData>)) {
          if (p?.earthlyBranch) map[p.earthlyBranch] = { name, palace: p }
        }
      }
    }
    if (chart?.palaces && Array.isArray(chart.palaces)) {
      for (const p of chart.palaces) {
        if (p?.earthlyBranch && !map[p.earthlyBranch]) {
          map[p.earthlyBranch] = { name: p.name, palace: p }
        }
      }
    }
    return map
  }, [d.palaces, chart?.palaces])

  const sanFang = useMemo(() => getSanFangSiZheng(selectedBranch), [selectedBranch])

  const handleGenerateAnnualFortune = async (decadeIdx: number, dy: AnyData, force = false) => {
    if (generatingDecade !== null) return
    if (!readingId) {
      toast.error(T(lang, '請先登入或保存占卜記錄後再推演流年精批', 'Please save reading to channel annual fortune'))
      return
    }
    setGeneratingDecade(decadeIdx)
    const [startAge, endAge] = (dy.ageRange || '').split('-').map((s: string) => parseInt(s.trim(), 10))
    const decadeYears = (liuNian || []).filter(ln => (startAge && endAge ? ln.age >= startAge && ln.age <= endAge : false))
    const derivedBirthYear = (liuNian && liuNian[0]) ? (liuNian[0].year - liuNian[0].age) : (new Date().getFullYear() - 30)
    const startYear = decadeYears[0]?.year || (derivedBirthYear + (startAge || 0))
    const endYear = decadeYears[decadeYears.length - 1]?.year || (startYear + 9)
    const palaceLabel = branchToPalaceMap[dy.earthlyBranch]?.name || undefined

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
            toast.error(T(lang, '解鎖大限流年失敗，請稍後重試', 'Unlock failed. Please retry.'))
          }
          return
        }
        const unlockData = await unlockRes.json()
        if (!unlockData.success) {
          toast.error(T(lang, '解鎖大限流年失敗，請稍後重試', 'Unlock failed. Please retry.'))
          return
        }
        const nextUnlocked = unlockData.unlockedDecades || Array.from(new Set([...unlockedDecades, decadeIdx]))
        setUnlockedDecades(nextUnlocked)
      }

      const res = await fetch(`/api/readings/${readingId}/annual-fortune`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: 'ziwei',
          decadeIndex: decadeIdx,
          decadeInfo: {
            startYear,
            endYear,
            startAge: startAge || 0,
            endAge: endAge || 0,
            stem: dy.heavenlyStem,
            branch: dy.earthlyBranch,
            palace: palaceLabel,
            theme: dy.theme,
            siHuaOverlay: dy.siHuaOverlay,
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
      if (targetYear) setActiveDecadeYear({ decadeIdx, year: targetYear })
      toast.success(T(lang, '本大限十年流年深度精批已生成！', 'Decade 10-year annual fortunes channeled!'))
    } catch (err) {
      toast.error(T(lang, '推演十年流年精批失敗，請稍後重試', 'Failed to generate annual fortunes. Please retry.'))
    } finally {
      setGeneratingDecade(null)
    }
  }

  const levelClass = (level: string) => {
    if (level?.includes('上')) return 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/35'
    if (level?.includes('下') || level?.includes('凶')) return 'bg-rose-500/15 text-rose-700 dark:text-rose-400 border-rose-500/35'
    return 'bg-sky-500/15 text-sky-700 dark:text-sky-400 border-sky-500/35'
  }

  return (
    <div className="space-y-2">
      {/* ═══ CHART DATA — Unified Oriental Sanctuary Chart Card (4x4 SanFang-SiZheng Grid First, Formation & SiHua Footer Below) ═══ */}
      {(d.palaces || chart?.palaces || formation || chart.fiveElementsClass) && (
        <div className="oriental-sanctuary-card p-5 sm:p-6 mb-5">
          <div className="space-y-5">
            {/* 4x4 Traditional Ring Grid with Live SanFang-SiZheng SVG Constellation */}
            {(d.palaces || chart?.palaces) && (
              <div className="overflow-x-auto lg:overflow-x-visible">
                <div className="grid grid-cols-4 rounded-xl overflow-hidden border border-[var(--card-border)] bg-gold/15 gap-[1px] min-w-[540px] lg:min-w-0">
                  {[0, 1, 2, 3].map((row) =>
                    [0, 1, 2, 3].map((col) => {
                      const isCenter = (row === 1 || row === 2) && (col === 1 || col === 2)
                      if (isCenter) {
                        if (row === 1 && col === 1) {
                          const pSelf = sanFang.self ? ZW_CENTER_ANCHORS[sanFang.self] : null
                          const pOpp = sanFang.opp ? ZW_CENTER_ANCHORS[sanFang.opp] : null
                          const pTri1 = sanFang.tri1 ? ZW_CENTER_ANCHORS[sanFang.tri1] : null
                          const pTri2 = sanFang.tri2 ? ZW_CENTER_ANCHORS[sanFang.tri2] : null
                          const selInfo = selectedBranch ? branchToPalaceMap[selectedBranch] : null
                          const oppInfo = sanFang.opp ? branchToPalaceMap[sanFang.opp] : null
                          const tri1Info = sanFang.tri1 ? branchToPalaceMap[sanFang.tri1] : null
                          const tri2Info = sanFang.tri2 ? branchToPalaceMap[sanFang.tri2] : null

                          return (
                            <div
                              key={`center-${row}-${col}`}
                              className="col-span-2 row-span-2 p-4 sm:p-5 bg-[var(--bg-primary)] flex flex-col items-center justify-center text-center relative overflow-hidden"
                            >
                              {/* Classical Astrolabe Ring & Live SanFang-SiZheng Constellation */}
                              <svg
                                className="absolute inset-0 w-full h-full pointer-events-none"
                                viewBox="0 0 200 200"
                                preserveAspectRatio="none"
                                aria-hidden="true"
                              >
                                <circle cx="100" cy="100" r="76" fill="none" stroke="var(--card-border)" strokeWidth="0.8" strokeDasharray="2 3" />
                                <circle cx="100" cy="100" r="52" fill="none" stroke="var(--card-border)" strokeWidth="0.6" opacity="0.6" />
                                {pSelf && pTri1 && pTri2 && (
                                  <polygon
                                    points={`${pSelf[0]},${pSelf[1]} ${pTri1[0]},${pTri1[1]} ${pTri2[0]},${pTri2[1]}`}
                                    fill="var(--gold)"
                                    fillOpacity="0.08"
                                    stroke="var(--gold)"
                                    strokeWidth="1"
                                    strokeOpacity="0.45"
                                  />
                                )}
                                {pSelf && pOpp && (
                                  <line
                                    x1={pSelf[0]}
                                    y1={pSelf[1]}
                                    x2={pOpp[0]}
                                    y2={pOpp[1]}
                                    stroke="var(--gold)"
                                    strokeWidth="1.2"
                                    strokeDasharray="4 3"
                                    strokeOpacity="0.65"
                                  />
                                )}
                                {pSelf && <circle cx={pSelf[0]} cy={pSelf[1]} r="3.5" fill="var(--gold)" />}
                                {pOpp && <circle cx={pOpp[0]} cy={pOpp[1]} r="2.8" fill="var(--gold)" fillOpacity="0.7" />}
                                {pTri1 && <circle cx={pTri1[0]} cy={pTri1[1]} r="2.4" fill="var(--gold)" fillOpacity="0.55" />}
                                {pTri2 && <circle cx={pTri2[0]} cy={pTri2[1]} r="2.4" fill="var(--gold)" fillOpacity="0.55" />}
                              </svg>

                              <div
                                className="relative z-10 px-3 py-2 rounded-xl space-y-1.5"
                                style={{ backgroundColor: 'color-mix(in srgb, var(--bg-primary) 88%, transparent)' }}
                              >
                                <h4 className="text-gold font-serif text-base font-semibold tracking-wide">
                                  {formation?.name || T(lang, '紫微天地盤', 'Zi Wei Plate')}
                                </h4>
                                <div className="text-[11px] text-[var(--text-muted)]">
                                  {[chart.fiveElementsClass, chart.lunarDate, chart.time].filter(Boolean).join(' · ')}
                                </div>
                                {selInfo ? (
                                  <div className="pt-1 space-y-0.5">
                                    <div className="text-xs font-medium text-[var(--text-primary)]">
                                      {T(lang, '聚焦：', 'Focus: ')}{selInfo.name}（{selectedBranch}）
                                    </div>
                                    <div className="text-[11px] text-[var(--text-secondary)]">
                                      {oppInfo ? `${T(lang, '對宮', 'Opp')} ${oppInfo.name}` : ''}
                                      {tri1Info && tri2Info ? ` · ${T(lang, '三合', 'Tri')} ${tri1Info.name}／${tri2Info.name}` : ''}
                                    </div>
                                  </div>
                                ) : (
                                  <div className="text-[11px] text-[var(--text-muted)] pt-1">
                                    {T(lang, '點擊任意宮位聯動三方四正', 'Click any palace for SanFang-SiZheng')}
                                  </div>
                                )}
                              </div>
                            </div>
                          )
                        }
                        return null
                      }

                      const pos = GRID_POSITIONS.find((g) => g.row === row && g.col === col)
                      if (!pos) return <div key={`empty-${row}-${col}`} />

                      const pInfo = branchToPalaceMap[pos.branch]
                      const palaceName = pInfo?.name || pos.branch
                      const palace = pInfo?.palace || {}
                      const majors = palace.majorStars || []
                      const isSoul = palaceName.includes('命')
                      const isBody = palace.isBodyPalace || palaceName.includes('身')
                      const isSelf = sanFang.self === pos.branch
                      const isOpp = sanFang.opp === pos.branch
                      const isTri = sanFang.tri1 === pos.branch || sanFang.tri2 === pos.branch

                      return (
                        <button
                          key={`cell-${pos.branch}`}
                          type="button"
                          aria-pressed={isSelf}
                          onClick={() => setSelectedBranch(isSelf ? null : pos.branch)}
                          className={`p-2.5 text-left transition-all cursor-pointer select-none flex flex-col justify-between min-h-[104px] focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-gold/80 ${
                            isSelf
                              ? 'bg-gold/15 ring-1 ring-inset ring-gold'
                              : isOpp
                              ? 'bg-[var(--accent-bg)] ring-1 ring-inset ring-gold/55'
                              : isTri
                              ? 'bg-[var(--accent-bg)] ring-1 ring-inset ring-gold/30'
                              : 'bg-[var(--bg-surface)] hover:bg-gold/5'
                          }`}
                        >
                          <div className="space-y-0.5">
                            <div className="flex items-start justify-between gap-1">
                              <div className="space-y-0.5 flex-1 min-w-0">
                                {majors.length > 0 ? (
                                  majors.map((s: AnyData, i: number) => (
                                    <div key={i} className="flex items-center gap-1 text-xs leading-snug">
                                      <span
                                        className={`font-serif font-semibold ${
                                          s.mutagen
                                            ? mutagenColor[s.mutagen] || ''
                                            : brightnessColor[s.brightness || ''] || 'text-[var(--text-primary)]'
                                        }`}
                                      >
                                        {s.name}
                                      </span>
                                      {s.brightness && (
                                        <span className={`text-[10px] ${brightnessColor[s.brightness] || ''}`}>
                                          {s.brightness}
                                        </span>
                                      )}
                                      {s.mutagen && (
                                        <span className={`inline-flex items-center justify-center w-4 h-4 rounded border text-[10px] font-bold leading-none ${mutagenSealClass[s.mutagen] || 'border-gold/30 text-gold'}`}>
                                          {s.mutagen}
                                        </span>
                                      )}
                                    </div>
                                  ))
                                ) : (
                                  <span className="text-[11px] text-[var(--text-muted)] italic">
                                    {T(lang, '借對宮', 'Mirrored')}
                                  </span>
                                )}
                              </div>

                              <div className="flex items-center gap-1 flex-shrink-0">
                                {isSelf && (
                                  <span className="px-1 rounded text-[10px] font-medium bg-[#2d1f0e] text-[#faf8f0] dark:bg-[#d4a853] dark:text-[#181105]">
                                    {T(lang, '本', 'S')}
                                  </span>
                                )}
                                {isOpp && (
                                  <span className="px-1 rounded text-[10px] border border-gold/40 bg-gold/10 text-gold">
                                    {T(lang, '對', 'O')}
                                  </span>
                                )}
                                {isTri && (
                                  <span className="px-1 rounded text-[10px] bg-gold/10 text-gold/90">
                                    {T(lang, '合', 'T')}
                                  </span>
                                )}
                                <span className="text-[10px] font-mono text-[var(--text-muted)]">
                                  {palace.heavenlyStem || ''}{pos.branch}
                                </span>
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center justify-between pt-1.5 mt-1.5 border-t border-gold/10 text-[10px]">
                            <span className={`font-serif font-medium inline-flex items-center gap-1 ${isSoul || isSelf ? 'text-gold' : 'text-[var(--text-secondary)]'}`}>
                              {isSoul && <span className="w-1.5 h-1.5 rounded-full bg-gold inline-block" />}
                              <span>{palaceName}</span>
                              {isBody && !palaceName.includes('身') && (
                                <span className="text-[9px] text-emerald-700 dark:text-emerald-400">({T(lang, '身', 'B')})</span>
                              )}
                            </span>
                            <span className="text-[var(--text-muted)]">
                              {palace.decadal?.range?.length === 2
                                ? `${palace.decadal.range[0]}-${palace.decadal.range[1]}`
                                : palace.changsheng12 || ''}
                            </span>
                          </div>
                        </button>
                      )
                    })
                  )}
                </div>
              </div>
            )}

            {/* Selected Palace Interactive Spotlight (100% Real Data, Zero In-Chart Master Buttons) */}
            <AnimatePresence>
              {selectedBranch && (() => {
                const pInfo = branchToPalaceMap[selectedBranch]
                if (!pInfo) return null
                const palace = pInfo.palace || {}
                const majors = palace.majorStars || []
                const minors = palace.minorStars || []
                const adjectives = palace.adjectiveStars || []
                const oppInfo = sanFang.opp ? branchToPalaceMap[sanFang.opp] : null
                const tri1Info = sanFang.tri1 ? branchToPalaceMap[sanFang.tri1] : null
                const tri2Info = sanFang.tri2 ? branchToPalaceMap[sanFang.tri2] : null
                return (
                  <motion.div
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    className="p-4 rounded-xl border border-gold/20 bg-[var(--accent-bg)] space-y-3 text-xs"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 pb-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-serif font-semibold text-[var(--text-primary)]">
                          {pInfo.name}（{palace.heavenlyStem || ''}{selectedBranch}）
                        </span>
                        {palace.decadal?.range && (
                          <span className="text-[var(--text-muted)]">
                            {T(lang, '大限', 'Decade')}：{palace.decadal.range[0]}–{palace.decadal.range[1]}{T(lang, '歲', 'yo')}
                          </span>
                        )}
                        {palace.changsheng12 && (
                          <span className="text-[var(--text-muted)]">
                            · {T(lang, '長生', 'Stage')}：{palace.changsheng12}
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-3">
                        {oppInfo && tri1Info && tri2Info && (
                          <span className="text-[11px] text-gold hidden sm:inline">
                            {T(lang, '三方四正', 'SanFang')}：{pInfo.name} ⇄ {oppInfo.name}・{tri1Info.name}・{tri2Info.name}
                          </span>
                        )}
                        <button
                          type="button"
                          onClick={() => setSelectedBranch(null)}
                          className="text-xs text-[var(--text-muted)] hover:text-[var(--text-primary)] px-1.5 py-0.5 rounded cursor-pointer transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-gold/80"
                        >
                          {T(lang, '收起', 'Close')}
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div>
                        <div className="text-[var(--text-muted)] text-[11px] mb-1 font-serif">
                          {T(lang, '主星曜', 'Major Stars')}
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {majors.length > 0 ? (
                            majors.map((s: AnyData, i: number) => (
                              <span
                                key={i}
                                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded border border-gold/20 bg-[var(--bg-surface)] font-serif font-medium ${
                                  s.mutagen ? mutagenColor[s.mutagen] || '' : brightnessColor[s.brightness] || 'text-[var(--text-primary)]'
                                }`}
                              >
                                <span>{s.name}</span>
                                {s.brightness && <span className="text-[10px] opacity-80">{s.brightness}</span>}
                                {s.mutagen && (
                                  <span className={`px-1 rounded text-[10px] font-bold border ${mutagenSealClass[s.mutagen] || ''}`}>
                                    {T(lang, '化', '')}{s.mutagen}
                                  </span>
                                )}
                              </span>
                            ))
                          ) : (
                            <span className="text-[var(--text-muted)]">{T(lang, '無正曜（借對宮看）', 'No Major Stars (Borrow Opposite)')}</span>
                          )}
                        </div>
                      </div>

                      <div>
                        <div className="text-[var(--text-muted)] text-[11px] mb-1 font-serif">
                          {T(lang, '輔佐煞曜', 'Auxiliary & Sha Stars')}
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {minors.length > 0 ? (
                            minors.map((s: AnyData, i: number) => (
                              <span key={i} className="text-[var(--text-secondary)]">
                                {s.name}{s.mutagen ? `[${s.mutagen}]` : ''}
                              </span>
                            ))
                          ) : (
                            <span className="text-[var(--text-muted)]">—</span>
                          )}
                        </div>
                      </div>

                      <div>
                        <div className="text-[var(--text-muted)] text-[11px] mb-1 font-serif">
                          {T(lang, '雜曜神煞', 'Adjective Stars')}
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {adjectives.length > 0 ? (
                            adjectives.slice(0, 8).map((s: AnyData, i: number) => (
                              <span key={i} className="text-[var(--text-muted)]">
                                {s.name}
                              </span>
                            ))
                          ) : (
                            <span className="text-[var(--text-muted)]">—</span>
                          )}
                        </div>
                      </div>
                    </div>

                    {typeof palace.analysis === 'string' && palace.analysis.trim().length > 0 && (
                      <p className="pt-1 text-[var(--text-secondary)] leading-relaxed">
                        {palace.analysis}
                      </p>
                    )}
                  </motion.div>
                )
              })()}
            </AnimatePresence>

            {/* Formation, Five-Elements Class & Natal SiHua Summary — anchored cleanly at the bottom of the chart card */}
            {(chart.fiveElementsClass || formation || (chart.siHua && chart.siHua.length > 0) || (d.patterns && d.patterns.length > 0)) && (
              <div className="pt-2 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="flex flex-wrap items-center gap-2">
                    {chart.fiveElementsClass && (
                      <span className="font-serif text-sm font-semibold text-gold">{chart.fiveElementsClass}</span>
                    )}
                    {chart.soul && (
                      <span className="text-[var(--text-secondary)]">
                        {T(lang, '命主', 'Soul')}：{chart.soul}
                      </span>
                    )}
                    {chart.body && (
                      <span className="text-[var(--text-secondary)]">
                        {T(lang, '身主', 'Body')}：{chart.body}
                      </span>
                    )}
                    {chart.zodiac && (
                      <span className="text-[var(--text-muted)]">· {chart.zodiac}</span>
                    )}
                  </div>
                  {formation && (
                    <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full border text-xs font-serif font-medium ${levelClass(formation.level)}`}>
                      <span>{formation.name}</span>
                      {formation.level && <span className="opacity-80">· {formation.level}</span>}
                    </span>
                  )}
                </div>

                {formation?.analysis && (
                  <p className="text-[var(--text-secondary)] text-xs leading-relaxed">{formation.analysis}</p>
                )}

                <div className="flex flex-wrap items-center justify-between gap-2">
                  {chart.siHua && chart.siHua.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {chart.siHua.map((sh: { star: string; type: string; palace: string }, i: number) => (
                        <span key={i} className={`px-2 py-0.5 rounded-md border text-[11px] font-medium ${mutagenSealClass[sh.type] || 'border-gold/20 bg-gold/5 text-[var(--text-secondary)]'}`}>
                          {sh.star}{T(lang, '化', ' ')}{sh.type}
                          {sh.palace ? <span className="opacity-75"> → {sh.palace}</span> : null}
                        </span>
                      ))}
                    </div>
                  )}

                  {d.patterns && d.patterns.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {d.patterns.map((p: AnyData, i: number) => (
                        <span
                          key={i}
                          className={`px-2 py-0.5 rounded-full text-[11px] font-medium border ${levelClass(p.level)}`}
                          title={p.description}
                        >
                          {p.name}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ═══ OVERVIEW — main text, NOT a drawer ═══ */}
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
              <span className="text-gold"><ZiWeiIcon size={17} /></span>
              <span>{T(lang, '總覽', 'Overview')}</span>
              {streaming && !hasContent && (
                <span className="inline-flex gap-0.5 ml-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-gold/60 animate-[dotPulseZW_1.4s_ease_infinite]" />
                  <span className="w-1.5 h-1.5 rounded-full bg-gold/60 animate-[dotPulseZW_1.4s_ease_0.2s_infinite]" />
                  <span className="w-1.5 h-1.5 rounded-full bg-gold/60 animate-[dotPulseZW_1.4s_ease_0.4s_infinite]" />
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
            .map((s) => {
              const rawSummary = (d.sectionSummaries as Record<string, string> | undefined)?.[s.key] || ''
              const cleanSummary = rawSummary ? (rawSummary.replace(/^[^a-zA-Z0-9\u4e00-\u9fa5]+/, '').trim() || rawSummary) : undefined
              return {
                key: s.key,
                icon: s.icon,
                title: T(lang, s.label, s.en),
                subtitle: cleanSummary,
                content: d.sections?.[s.key],
              }
            })}
        />
      )}
      <style jsx global>{`
        @keyframes dotPulseZW {
          0%, 80%, 100% { opacity: 0.2; transform: scale(0.8); }
          40% { opacity: 1; transform: scale(1); }
        }
      `}</style>

      {/* ═══ KEY PREDICTIONS ═══ */}
      <StreamingKeyPredictions predictions={keyPredictions} streaming={streaming} delay={0.1} />

      {/* ═══ KEY ADVICE (Lucky Colors & Directions moved to title PersonInfoHeader) ═══ */}
      <StreamingKeyAdvice items={d.keyAdvice} streaming={streaming} delay={0.12} />

      {/* ═══ DA XIAN & 10-YEAR ANNUAL FORTUNE (BaZi-Unified 8-Step Selector & 10-Year Inspector) ═══ */}
      {fullDaXianList && fullDaXianList.length > 0 && (() => {
        const i = selectedDaXianIndex < fullDaXianList.length ? selectedDaXianIndex : 0
        const dy = fullDaXianList[i] || fullDaXianList[0]
        const stemEl = charElement(dy.heavenlyStem || '')
        const currentYear = new Date().getFullYear()
        const currentAge = (liuNian || []).find(l => l.year === currentYear)?.age
        const [startAge, endAge] = (dy.ageRange || '').split('-').map((s: string) => parseInt(s.trim(), 10))
        const birthYear = (liuNian && liuNian[0]) ? (liuNian[0].year - liuNian[0].age) : (currentYear - 30)
        const startYear = birthYear + (startAge || 0)
        const endYear = birthYear + (endAge || (startAge || 0) + 9)

        const decadeKey = `decade_${i}`
        const hasAiFortunes = Boolean(detailedFortunes[decadeKey] && detailedFortunes[decadeKey].length > 0)
        const isGeneratingThisDecade = generatingDecade === i
        const isDecadeUnlocked = isDaYunUnlocked(i, unlockedDecades, freeDaYunLimit)
        const palaceEntry = branchToPalaceMap[dy.earthlyBranch]
        const palaceName = palaceEntry?.name || ''

        const YEAR_STEMS = ['甲', '乙', '丙', '丁', '戊', '己', '庚', '辛', '壬', '癸']
        const YEAR_BRANCHES = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥']
        const rawDecadeYears = (liuNian || []).filter(ln => (startAge && endAge ? ln.age >= startAge && ln.age <= endAge : false))

        const fullDecadeYears = Array.from({ length: 10 }, (_, idx) => {
          const age = (startAge || 20) + idx
          const existingLn = rawDecadeYears.find(ln => ln.age === age)
          const aiYear = detailedFortunes[decadeKey]?.find(f => f.age === age || (existingLn && f.year === existingLn.year))
          const year = existingLn?.year || aiYear?.year || (birthYear + age)
          const yrStem = YEAR_STEMS[((year - 4) % 10 + 10) % 10]
          const yrBranch = YEAR_BRANCHES[((year - 4) % 12 + 12) % 12]

          return {
            year,
            age,
            earthlyBranch: existingLn?.earthlyBranch || yrBranch,
            ganZhi: aiYear?.ganZhi || `${yrStem}${yrBranch}`,
            yearlyMutagen: existingLn?.yearlyMutagen || [],
            huaLuPalace: existingLn?.huaLuPalace || '',
            huaJiPalace: existingLn?.huaJiPalace || '',
            isLucky: aiYear?.isLucky ?? existingLn?.isLucky ?? null,
          }
        })

        return (
          <motion.section initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.08 }} className="pt-4">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3.5">
              <h3 className="font-serif text-lg font-medium text-[var(--text-primary)] flex items-center gap-2">
                <KeyPredictionIcon size={17} className="text-gold" />
                <span>{T(lang, '大限', 'Da Xian')}</span>
              </h3>
            </div>

            <div className="oriental-sanctuary-card p-5 sm:p-7 space-y-5">
              {/* Horizontal DaXian Selection Strip (8 Decades, full-width balanced identical to BaZi) */}
              <div className="flex gap-2.5 overflow-x-auto scrollbar-hide -mx-2 px-2 py-3">
                {fullDaXianList.map((dec: AnyData, idx: number) => {
                  const decStemEl = charElement(dec.heavenlyStem || '')
                  const [dStartAge, dEndAge] = (dec.ageRange || '').split('-').map((s: string) => parseInt(s.trim(), 10))
                  const isCurrent = Boolean(currentAge && dStartAge && dEndAge && currentAge >= dStartAge && currentAge <= dEndAge)
                  const isSelected = idx === i
                  const isUnlocked = isDaYunUnlocked(idx, unlockedDecades, freeDaYunLimit)
                  const hasDecadeFortunes = Boolean(detailedFortunes[`decade_${idx}`]?.length)
                  const dStartYear = birthYear + (dStartAge || 0)

                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => {
                        setSelectedDaXianIndex(idx)
                        setActiveDecadeYear(null)
                      }}
                      className={`flex-1 min-w-[4.75rem] text-center px-2 py-2.5 rounded-xl border transition-all relative cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-gold/80 focus-visible:ring-offset-1 focus-visible:ring-offset-[var(--bg-surface)] ${
                        isSelected
                          ? 'border-gold ring-2 ring-gold/60 bg-gold/20 shadow-md scale-105 z-10'
                          : isCurrent
                          ? 'border-gold/60 ring-1 ring-gold/30 bg-gold/10'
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
                        {dec.ageRange}{T(lang, '歲', '')}
                      </div>
                      <div className="my-1 leading-none tracking-wide">
                        <span className={`text-lg font-serif font-bold ${elClr[decStemEl] || 'text-gold'}`}>{dec.heavenlyStem}</span>
                        <span className="text-lg font-serif font-bold text-gold">{dec.earthlyBranch}</span>
                      </div>
                      <div className="text-[var(--text-muted)] text-[11px] flex items-center justify-center gap-1 mt-1.5 leading-none">
                        <span>{dStartYear}</span>
                        {idx < freeDaYunLimit ? (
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
              {dy && (
                <div className="pt-1 space-y-5">
                  {/* Decade Header Banner */}
                  <div className="flex flex-wrap items-baseline gap-2.5">
                    <span className="text-base sm:text-lg font-serif font-semibold text-[var(--text-primary)]">
                      {T(lang, `第 ${i + 1} 步大限：`, `Decade ${i + 1}: `)}
                      <span className={elClr[stemEl] || ''}>{dy.heavenlyStem}</span>
                      <span>{dy.earthlyBranch}</span>
                    </span>
                    {palaceName && (
                      <span className="text-xs px-2 py-0.5 rounded-md bg-gold/10 border border-gold/25 text-gold font-serif">
                        {palaceName}
                      </span>
                    )}
                    <span className="text-xs sm:text-[13px] text-[var(--text-muted)]">
                      {startYear}–{endYear}年（{dy.ageRange}{T(lang, '歲', '')}）
                    </span>
                  </div>

                  {/* Full-Width Decade Overview (Upgraded 14–15px typography, airy leading) */}
                  <div className="space-y-3">
                    {dy.theme ? (
                      <p className="text-[var(--text-primary)] text-[15px] leading-[1.8]">{dy.theme}</p>
                    ) : (
                      <p className="text-[var(--text-secondary)] text-[15px] leading-[1.8]">
                        {T(
                          lang,
                          `此步大限行至「${dy.heavenlyStem}${dy.earthlyBranch}」${palaceName ? `（${palaceName}）` : ''}，管轄 ${dy.ageRange} 歲十年氣運，引動大限四化與三方四正星曜交會。`,
                          `Decade cycle in ${dy.heavenlyStem}${dy.earthlyBranch}${palaceName ? ` (${palaceName})` : ''}, governing ages ${dy.ageRange}.`
                        )}
                      </p>
                    )}
                    {dy.siHuaOverlay ? (
                      <p className="text-[var(--text-secondary)] text-[14px] leading-[1.78]">
                        <span className="text-gold font-medium">{T(lang, '四化疊加：', 'SiHua Overlay: ')}</span>{dy.siHuaOverlay}
                      </p>
                    ) : Array.isArray(dy.mutagen) && dy.mutagen.filter(Boolean).length === 4 ? (
                      <p className="text-[var(--text-secondary)] text-[14px] leading-[1.78]">
                        <span className="text-gold font-medium">{T(lang, '大限四化：', 'Decade SiHua: ')}</span>
                        {`${dy.heavenlyStem}干引動 ${dy.mutagen[0]}化祿、${dy.mutagen[1]}化權、${dy.mutagen[2]}化科、${dy.mutagen[3]}化忌`}
                      </p>
                    ) : null}
                    {dy.keyEvents && dy.keyEvents.length > 0 && (
                      <div className="space-y-1.5 text-[14px] leading-[1.75]">
                        <div className="text-[var(--text-muted)] text-xs font-medium">{T(lang, '關鍵事件：', 'Key Events:')}</div>
                        {dy.keyEvents.map((ke: AnyData, j: number) => (
                          <div key={j} className="flex flex-wrap gap-2 items-baseline">
                            <span className="text-gold text-[13px] font-mono font-medium flex-shrink-0">{ke.age}</span>
                            <span className="text-[var(--text-secondary)]">{ke.event}</span>
                            {ke.basis && <span className="text-[var(--text-muted)] text-xs italic">（{ke.basis}）</span>}
                          </div>
                        ))}
                      </div>
                    )}
                    {dy.advice && (
                      <div className="pl-3.5 py-1 border-l-2 border-gold text-[var(--text-primary)] text-[14px] leading-[1.78]">
                        {dy.advice}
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
                        {hasAiFortunes ? (
                          <button
                            type="button"
                            onClick={() => handleGenerateAnnualFortune(i, dy, true)}
                            disabled={isGeneratingThisDecade}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs text-[var(--text-muted)] hover:text-gold border border-gold/20 hover:border-gold/40 flex-shrink-0 whitespace-nowrap transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-gold/80"
                            title={T(lang, '重新調用大模型推演此十年流年', 'Re-channel 10-year annual fortunes')}
                          >
                            <RefreshIcon size={11} />
                            <span>{T(lang, '重新推演', 'Re-channel')}</span>
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleGenerateAnnualFortune(i, dy)}
                            disabled={isGeneratingThisDecade}
                            className="group px-3.5 py-1.5 rounded-lg bg-[#2d1f0e] text-[#faf8f0] dark:bg-[#e0b865] dark:text-[#181105] hover:opacity-90 active:scale-[0.99] transition-all text-xs font-serif font-medium inline-flex items-center gap-1.5 flex-shrink-0 cursor-pointer disabled:opacity-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-gold/80 focus-visible:ring-offset-1 focus-visible:ring-offset-[var(--bg-surface)]"
                          >
                            {isGeneratingThisDecade ? (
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

                    {/* 10-Year Buttons Grid */}
                    <div className="grid grid-cols-5 sm:grid-cols-10 gap-1.5 py-3 px-1.5">
                      {fullDecadeYears.map((ln) => {
                        const isCurrentYear = ln.year === currentYear
                        const isSelected = activeDecadeYear?.decadeIdx === i && activeDecadeYear?.year === ln.year
                        const luckyBadge = ln.isLucky === true ? LUCK_TAG_CLASS.good : ln.isLucky === false ? LUCK_TAG_CLASS.bad : LUCK_TAG_CLASS.neutral
                        const hasAiFortune = Boolean(detailedFortunes[decadeKey]?.some(f => f.year === ln.year))

                        return (
                          <button
                            key={ln.year}
                            type="button"
                            onClick={() => setActiveDecadeYear(isSelected ? null : { decadeIdx: i, year: ln.year })}
                            className={`py-2.5 px-1 rounded-xl border text-center transition-all relative cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-gold/80 focus-visible:ring-offset-1 focus-visible:ring-offset-[var(--bg-surface)] ${
                              isSelected
                                ? 'border-gold ring-2 ring-gold bg-gold/25 shadow-md scale-105 z-10'
                                : isCurrentYear
                                ? 'border-gold/60 bg-gold/10'
                                : 'border-gold/15 hover:border-gold/35 bg-gold/5'
                            }`}
                          >
                            {hasAiFortune && (
                              <span className="absolute top-1.5 right-1.5 w-1.5 h-1.5 rounded-full bg-gold" title="精批已就緒" />
                            )}
                            <div className={`text-[11px] leading-tight ${isSelected ? 'text-gold' : 'text-[var(--text-muted)]'}`}>{ln.year}</div>
                            <div className="text-[15px] font-serif font-bold my-1 leading-none text-gold">
                              {ln.earthlyBranch}宮
                            </div>
                            <div className="text-[11px] text-[var(--text-muted)] leading-tight">{ln.age}{T(lang, '歲', '')}</div>
                            <div className="mt-1.5">
                              <span className={`inline-block text-[10px] font-medium px-2 py-0.5 rounded-full border leading-none ${luckyBadge}`}>
                                {ln.isLucky === true ? '祿' : ln.isLucky === false ? '忌' : '平'}
                              </span>
                            </div>
                          </button>
                        )
                      })}
                    </div>

                    {/* Active Year Detailed Fortune Inspector — Plan A Unboxed Hairline 2×2 Matrix & 14px Typography */}
                    {activeDecadeYear?.decadeIdx === i && (() => {
                      const ln = fullDecadeYears.find(y => y.year === activeDecadeYear.year)
                      const aiFortune = detailedFortunes[decadeKey]?.find(f => f.year === activeDecadeYear.year)
                      if (!ln && !aiFortune) return null

                      const displayYear = aiFortune?.year || ln?.year || currentYear
                      const displayAge = aiFortune?.age || ln?.age || 0
                      const quads = aiFortune
                        ? [
                            { key: 'career', icon: <CareerIcon size={14} className="text-gold" />, title: T(lang, '事業官祿', 'Career'), text: aiFortune.career },
                            { key: 'wealth', icon: <WealthIcon size={14} className="text-gold" />, title: T(lang, '財帛營謀', 'Wealth'), text: aiFortune.wealth },
                            { key: 'romance', icon: <MarriageIcon size={14} className="text-gold" />, title: T(lang, '夫妻姻緣', 'Romance'), text: aiFortune.romance },
                            { key: 'health', icon: <HealthIcon size={14} className="text-gold" />, title: T(lang, '疾厄身心', 'Health'), text: aiFortune.health },
                          ].filter(q => Boolean(q.text))
                        : []

                      return (
                        <div className="p-5 sm:p-6 rounded-2xl bg-[var(--accent-bg)] border border-gold/25 space-y-5 animate-fadeIn">
                          <div className="flex flex-wrap items-center justify-between gap-2 pb-1">
                            <div className="flex flex-wrap items-center gap-2.5">
                              <span className="text-gold font-serif font-semibold text-base sm:text-lg tracking-wide">
                                {displayYear}年（{displayAge}{T(lang, '歲', '')}）· {aiFortune?.ganZhi || (ln ? `${ln.earthlyBranch}宮` : '')}
                              </span>
                              {ln && (
                                <span className="text-xs px-2 py-0.5 rounded-md bg-gold/15 text-gold font-medium">
                                  {T(lang, '流年命宮', 'Palace')}：{ln.earthlyBranch}
                                </span>
                              )}
                              {!aiFortune && (
                                <span className="text-xs px-2 py-0.5 rounded-full bg-gold/10 border border-gold/20 text-gold">
                                  {T(lang, '星曜概覽', 'Overview')}
                                </span>
                              )}
                            </div>
                            <button
                              type="button"
                              onClick={() => setActiveDecadeYear(null)}
                              className="text-xs text-[var(--text-muted)] hover:text-gold p-1.5 rounded-lg cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-gold/80"
                              aria-label={T(lang, '收起流年詳情', 'Close year detail')}
                            >
                              <CloseIcon size={14} />
                            </button>
                          </div>

                          {aiFortune ? (
                            /* ═══ FULL AI-CHANNELED ZIWEI ANNUAL FORTUNE (Unboxed Hairline Typography) ═══ */
                            <div className="space-y-5">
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

                              {/* SiHua Overlay Interaction & Advice */}
                              {(aiFortune.interaction || aiFortune.advice) && (
                                <div className="space-y-3 text-[14px] leading-[1.78]">
                                  {aiFortune.interaction && (
                                    <p className="text-[var(--text-secondary)]">
                                      <span className="text-gold font-medium mr-1">{T(lang, '四化疊引：', 'SiHua Overlay: ')}</span>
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
                            /* ═══ BASIC OVERVIEW FALLBACK ═══ */
                            <div className="text-[14px] leading-[1.78] text-[var(--text-secondary)]">
                              {T(lang,
                                `此年流年命宮落在「${ln?.earthlyBranch || ''}」宮，化祿入${ln?.huaLuPalace || '三方'}，化忌入${ln?.huaJiPalace || '四正'}。`,
                                `Annual life palace resides in ${ln?.earthlyBranch || ''}, Hua Lu in ${ln?.huaLuPalace || ''}, Hua Ji in ${ln?.huaJiPalace || ''}.`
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
      {!isPaipan && qaReady && <XuanjiChatCard readingResult={rawResult || ''} readingType="ziwei" readingId={readingId} isShared={isShared} chatMessages={chatMessages} delay={0.14} />}
    </div>
  )
}
