import { describe, it, expect } from 'vitest'
import fs from 'fs'
import path from 'path'

describe('BaziResultV2 DaYun Strip & Annual Grid Border Clipping Guard', () => {
  const baziV2Path = path.resolve(__dirname, '../BaziResultV2.tsx')
  const ziweiV2Path = path.resolve(__dirname, '../ZiweiResultV2.tsx')

  it('gives the overflow-x-auto DaYun/DaXian strip generous top, bottom, and horizontal padding in both BaziResultV2 and ZiweiResultV2', () => {
    const baziContent = fs.readFileSync(baziV2Path, 'utf-8')
    const ziweiContent = fs.readFileSync(ziweiV2Path, 'utf-8')

    // Regression: `overflow-x-auto` forces `overflow-y: auto` in CSS; without generous top/bottom buffer,
    // `scale-105` + `ring-2` + focus ring on selected DaYun/DaXian cards slices off top/left/right borders.
    expect(baziContent).toContain('overflow-x-auto scrollbar-hide -mx-2 px-2 py-3')
    expect(ziweiContent).toContain('overflow-x-auto scrollbar-hide -mx-2 px-2 py-3')
    // DaYun/DaXian strip cards stretch full-width (`flex-1 min-w-[4.75rem]`) with spacious 14px unboxed annual detail typography
    expect(baziContent).toContain('flex-1 min-w-[4.75rem]')
    expect(ziweiContent).toContain('flex-1 min-w-[4.75rem]')
    expect(baziContent).toContain('text-[14px] leading-[1.78]')
    expect(ziweiContent).toContain('text-[14px] leading-[1.78]')
    // DaYun/DaXian decade cards also display the top-right gold dot once their 10-year annual fortunes are channeled
    expect(baziContent).toContain('const hasDecadeFortunes = Boolean(detailedFortunes[`decade_${i}`]?.length)')
    expect(ziweiContent).toContain('const hasDecadeFortunes = Boolean(detailedFortunes[`decade_${idx}`]?.length)')
    expect(baziContent).toContain("title={T(lang, '已推演十年流年', '10-year fortunes channeled')}")
    expect(ziweiContent).toContain("title={T(lang, '已推演十年流年', '10-year fortunes channeled')}")
    // Regression: root wrappers of BaziResultV2 / ZiweiResultV2 must NOT use `overflow-x-auto`
    // because implicit `overflow-y: auto` slices off the top border of hovered/focused cards (`translateY(-2px)`).
    expect(baziContent).not.toContain('<div className="space-y-3 sm:space-y-4 overflow-x-auto">')
    expect(ziweiContent).not.toContain('<div className="space-y-3 sm:space-y-4 overflow-x-auto">')
    // Regression: ZiWei must build a full 8-step DaXian list from deterministic decadalSiHua/palaces
    // so it never renders only 1 decade when LLM daYunAnalysis has 1 entry.
    expect(ziweiContent).toContain('const fullDaXianList: AnyData[] = useMemo')
    expect(ziweiContent).toContain('baseDecades.slice(0, 8)')
  })

  it('elevates the selected DaYun card above adjacent rings with z-10', () => {
    const content = fs.readFileSync(baziV2Path, 'utf-8')

    expect(content).toContain('border-gold ring-2 ring-gold/60 bg-gold/20 shadow-md scale-105 z-10')
  })

  it('provides clean padding, focus-visible rings, and unified 10-column desktop layout in BaziResultV2, ZiweiResultV2, and SectionDrawer', () => {
    const baziContent = fs.readFileSync(baziV2Path, 'utf-8')
    const ziweiContent = fs.readFileSync(ziweiV2Path, 'utf-8')
    const drawerContent = fs.readFileSync(path.resolve(__dirname, '../SectionDrawer.tsx'), 'utf-8')

    expect(baziContent).toContain('grid grid-cols-5 sm:grid-cols-10 gap-1.5 py-3 px-1.5')
    expect(ziweiContent).toContain('grid grid-cols-5 sm:grid-cols-10 gap-1.5 py-3 px-1.5')
    expect(baziContent).toContain('focus-visible:ring-2 focus-visible:ring-gold/80')
    expect(ziweiContent).toContain('focus-visible:ring-2 focus-visible:ring-gold/80')
    // SectionDrawer uses inset focus ring so overflow-hidden never clips top edge
    expect(drawerContent).toContain('focus-visible:ring-inset focus-visible:ring-gold/70')
    // Ziwei formation/pattern level badges avoid unreadable light-mode hex #eab308
    expect(ziweiContent).not.toContain('#eab308')

    // Regression: BaZi must stack Decade Overview and 10-Year Annual Fortunes full-width like ZiWei,
    // never trapping the 10-year grid and expanded year details inside a narrow md:col-span-7 side column.
    expect(baziContent).not.toContain('md:col-span-5')
    expect(baziContent).not.toContain('md:col-span-7')
  })

  it('places the BaZi Chart at the very top of BaziResultV2 before Formation & LLM sections, and DaYun after Key Advice', () => {
    const baziContent = fs.readFileSync(baziV2Path, 'utf-8')
    const ziweiContent = fs.readFileSync(ziweiV2Path, 'utf-8')

    const chartIdx = baziContent.indexOf('═══ CHART DATA — Unified Oriental Sanctuary Chart Card')
    const formationIdx = baziContent.indexOf('═══ FORMATION BADGE + DAY MASTER ═══')
    const overviewIdx = baziContent.indexOf('═══ OVERVIEW — main text')
    const keyPredictionsIdx = baziContent.indexOf('═══ KEY PREDICTIONS ═══')
    const keyAdviceIdx = baziContent.indexOf('═══ KEY ADVICE')
    const dayunIdx = baziContent.indexOf('═══ DA YUN & 10-YEAR ANNUAL FORTUNE ═══')

    // Regression: Static BaZi chart renders first inside unified pure oriental-sanctuary-card (no redundant header bar)
    expect(chartIdx).toBeGreaterThan(0)
    expect(formationIdx).toBeGreaterThan(chartIdx)
    expect(overviewIdx).toBeGreaterThan(formationIdx)
    expect(baziContent).toContain('<div className="oriental-sanctuary-card p-5 sm:p-6 mb-5">')
    expect(baziContent).not.toContain('title={T(lang, \'八字命盤\', \'BaZi Chart\')}')

    // Regression: DaYun interactive fortune section sits after Key Advice (Lucky Info moved to PersonInfoHeader)
    expect(keyPredictionsIdx).toBeGreaterThan(overviewIdx)
    expect(keyAdviceIdx).toBeGreaterThan(keyPredictionsIdx)
    expect(dayunIdx).toBeGreaterThan(keyAdviceIdx)
    expect(baziContent).not.toContain('luckyInfo={d.luckyInfo}')
    expect(baziContent).not.toContain('<StreamingLuckyInfo')

    // Regression: ZiWei DaXian also sits after Key Advice (unified with BaZi; Lucky Info in PersonInfoHeader)
    const zwPredictionsIdx = ziweiContent.indexOf('═══ KEY PREDICTIONS ═══')
    const zwAdviceIdx = ziweiContent.indexOf('═══ KEY ADVICE')
    const zwDaXianIdx = ziweiContent.indexOf('═══ DA XIAN & 10-YEAR ANNUAL FORTUNE')
    expect(zwAdviceIdx).toBeGreaterThan(zwPredictionsIdx)
    expect(zwDaXianIdx).toBeGreaterThan(zwAdviceIdx)
    expect(ziweiContent).not.toContain('luckyInfo={d.luckyInfo}')
    expect(ziweiContent).not.toContain('<StreamingLuckyInfo')

    // No duplicate inner <PersonInfoHeader> inside result components (consolidated in ReadingResultCard)
    expect(baziContent).not.toContain('<PersonInfoHeader')
    expect(ziweiContent).not.toContain('<PersonInfoHeader')

    // Redundant dot strip "流年一覽" is superseded by the interactive 10-year annual fortune grids
    expect(baziContent).not.toContain('流年一覽')
    expect(ziweiContent).not.toContain('流年一覽')
  })

  it('renders the concise sanctuary 推演流年 button in both BaziResultV2 and ZiweiResultV2 without verbose cost pills', () => {
    const baziContent = fs.readFileSync(baziV2Path, 'utf-8')
    const ziweiContent = fs.readFileSync(ziweiV2Path, 'utf-8')

    expect(baziContent).toContain("T(lang, '推演流年', 'Channel')")
    expect(ziweiContent).toContain("T(lang, '推演流年', 'Channel')")
    expect(baziContent).toContain("T(lang, '免費', 'Free')")
    expect(baziContent).toContain('T(lang, `${unlockCost} 機緣`, `${unlockCost} pt`)')
    expect(ziweiContent).toContain("T(lang, '免費', 'Free')")
    expect(ziweiContent).toContain('T(lang, `${unlockCost} 機緣`, `${unlockCost} pt`)')
    expect(baziContent).not.toContain('生成十年流年精批')
    expect(ziweiContent).not.toContain('生成十年流年精批')
    expect(baziContent).not.toContain('免費 · 0點')
    expect(ziweiContent).not.toContain('免費 · 0點')
    expect(baziContent).toContain('hover:text-gold border border-gold/20 hover:border-gold/40 flex-shrink-0 whitespace-nowrap transition-colors cursor-pointer')
    expect(ziweiContent).toContain('hover:text-gold border border-gold/20 hover:border-gold/40 flex-shrink-0 whitespace-nowrap transition-colors cursor-pointer')
    expect(baziContent).not.toContain('欲深入解析該流年歲運引動、吉凶轉折與月令應期？')
    expect(baziContent).not.toContain('玄機深度精批：本步大運十年逐年詳批')
    expect(ziweiContent).not.toContain('玄機深度精批：本大限十年流年逐年詳批')
  })

  it('deduplicates Decade-level vs 10-Year vs Single-Year actions in both BaziResultV2 and ZiweiResultV2', () => {
    const baziContent = fs.readFileSync(baziV2Path, 'utf-8')
    const ziweiContent = fs.readFileSync(ziweiV2Path, 'utf-8')

    // 1. No duplicate "生成本十年流年精批" footer inside the expanded single-year fallback card
    expect(baziContent).not.toContain('生成本十年流年精批')
    expect(ziweiContent).not.toContain('生成本十年流年精批')
    expect(baziContent).not.toContain('點擊按鈕推演此十年完整的流年詳批')
    expect(ziweiContent).not.toContain('點擊按鈕推演此十年完整的流年詳批')
    expect(baziContent).not.toContain('向玄機大師追問【')

    // 2. Concise DaYun/DaXian and Annual headings + removal of noisy status pills ("十年流年精批已就緒", "玄機深度精批")
    expect(baziContent).toContain("T(lang, '大運', 'Da Yun')")
    expect(ziweiContent).toContain("T(lang, '大限', 'Da Xian')")
    expect(baziContent).toContain("T(lang, '流年', 'Annual')")
    expect(ziweiContent).toContain("T(lang, '流年', 'Annual')")
    expect(baziContent).not.toContain('十年流年精批已就緒')
    expect(ziweiContent).not.toContain('十年流年精批已就緒')
    expect(baziContent).not.toContain('玄機深度精批')
    expect(ziweiContent).not.toContain('玄機深度精批')
    expect(baziContent).not.toContain('大運排盤（點擊任一步大運展開十年流年）')
    expect(ziweiContent).not.toContain('大限排盤（點擊任一步大限展開十年流年）')
    expect(baziContent).not.toContain('本大運十年流年（點選年份查看）')
    expect(ziweiContent).not.toContain('本大限十年流年（點選年份查看）')

    // 2b. Desktop BaZi & ZiWei charts fit cleanly without horizontal scroll (no opacity-0 phantom tooltip overflow)
    //     and BaZi uses Golden-Ratio (38.2% : 61.8%) colgroup proportions giving Four Pillars visual priority over 命宮/身宮/胎元
    expect(baziContent).toContain('overflow-x-auto lg:overflow-x-visible')
    expect(baziContent).toContain('lg:min-w-0 lg:table-fixed')
    expect(baziContent).toContain('<colgroup>')
    expect(baziContent).toContain("'10.6%'")
    expect(baziContent).toContain("'15.45%'")
    expect(baziContent).not.toContain('whitespace-nowrap opacity-0 group-hover:opacity-100')
    expect(ziweiContent).toContain('overflow-x-auto lg:overflow-x-visible')
    expect(ziweiContent).toContain('min-w-[540px] lg:min-w-0')

    // 3. All scattered in-chart Master buttons are removed (unified cleanly in bottom InContextMasterPrompt + persistent Master dock)
    expect(baziContent).not.toContain("T(lang, '追問此大運', 'Ask Master')")
    expect(ziweiContent).not.toContain("T(lang, '追問此大限', 'Ask Master')")
    expect(baziContent).not.toContain('T(lang, `追問 ${ln.year} 流年`, `Ask ${ln.year}`)')
    expect(ziweiContent).not.toContain('T(lang, `追問 ${displayYear} 流年`, `Ask ${displayYear}`)')
    expect(ziweiContent).not.toContain('向玄機大師追問【')

    // 4. Removes redundant "前3步免費 · 第4步起依大運階梯以機緣解鎖" text and uses UnlockSealIcon instead of plain "開" text
    expect(baziContent).not.toContain('依大運階梯以機緣解鎖')
    expect(ziweiContent).not.toContain('依大限階梯以機緣解鎖')
    expect(baziContent).toContain('<UnlockSealIcon size={11} color="#d4a853" />')
    expect(ziweiContent).toContain('<UnlockSealIcon size={11} color="#d4a853" />')
    expect(baziContent).not.toContain('<span className="text-[8px] text-gold">開</span>')
    expect(ziweiContent).not.toContain('<span className="text-[8px] text-gold">開</span>')
  })
})
