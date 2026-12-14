import { describe, it, expect } from 'vitest'
import { getDailyAlmanac, DAILY_HEXAGRAMS } from '../dailyAlmanac'

describe('Daily Almanac & Hexagram Engine — 100% Authentic Deterministic Calculations', () => {
  it('generates deterministic, authentic tyme4ts almanac data without fake luckScore', () => {
    const testDate = new Date(2026, 11, 12, 12, 0, 0) // 2026-12-12 (丙午年 庚子月 庚申日)
    const almanac1 = getDailyAlmanac(testDate)
    const almanac2 = getDailyAlmanac(testDate)

    expect(almanac1).toEqual(almanac2)
    expect(almanac1.solarDate).toBe('2026年12月12日')
    expect(almanac1.ganZhi).toBe('丙午年 庚子月 庚申日')
    // Real Day Stem 庚 -> 金, NaYin -> 石榴木, Duty -> 成
    expect(almanac1.dominantElement).toBe('金')
    expect(almanac1.nayin).toBe('石榴木')
    expect(almanac1.duty).toBe('成')
    // Real tyme4ts recommends & avoids converted to Traditional Chinese
    expect(almanac1.yi).toEqual(['解除', '掃舍', '餘事勿取'])
    expect(almanac1.ji).toEqual(['諸事不宜'])
    // Real Shao Yong Meihua date hexagram: (午7 + 十一月11)%8=2(兌), (7+11+4)%8=6(坎) -> 澤水困 (#47)
    expect(almanac1.dailyHexagram.number).toBe(47)
    expect(almanac1.dailyHexagram.name).toBe('澤水困')
    expect(almanac1.dailyHexagram.symbol).toBe('䷮')
    expect(almanac1.dailyHexagram.summary).toBe('逆境守心，蓄勢待轉')
    expect(almanac1.dailyHexagram.image).toContain('澤無水')
    expect(almanac1.dailyHexagram.judgment.length).toBeGreaterThan(0)
    // No fake luckScore property
    expect('luckScore' in almanac1).toBe(false)
  })

  it('exposes all 64 canonical King Wen hexagrams with official Unicode symbols', () => {
    expect(DAILY_HEXAGRAMS).toHaveLength(64)
    const qian = DAILY_HEXAGRAMS.find((h) => h.name === '乾為天')
    expect(qian).toBeDefined()
    expect(qian?.number).toBe(1)
    expect(qian?.symbol).toBe('䷀')
    expect(qian?.judgment).toBeDefined()
    expect(qian?.image).toContain('自強不息')

    const weiji = DAILY_HEXAGRAMS[63]
    expect(weiji.number).toBe(64)
    expect(weiji.name).toBe('火水未濟')
    expect(weiji.symbol).toBe('䷿')
    // Every single one of the 64 hexagrams has a concise plain-language summary
    for (const h of DAILY_HEXAGRAMS) {
      expect(h.summary.length).toBeGreaterThanOrEqual(7)
      expect(h.summary.length).toBeLessThanOrEqual(12)
    }
  })

  it('produces valid Traditional Chinese output with zero common simplified characters across an entire year', () => {
    const forbiddenSimp = /[开动门仓补订纳车亲机种盖竖桥殓启钻坟财渔饰墙涂养厕坏针绘猎斋学问货挂结网佣帐经络医寿产扫筑马诸庙断蚁归词讼头涧蜡杨雳长驿钗钏炉剑锋灯闭满执闰腊惊蛰谷处宁馀]/

    for (let dayOfYear = 0; dayOfYear < 365; dayOfYear++) {
      const d = new Date(2026, 0, 1 + dayOfYear, 12, 0, 0)
      const a = getDailyAlmanac(d)

      expect(a.dominantElement).toMatch(/^[金木水火土]$/)
      expect(a.yi.length).toBeGreaterThanOrEqual(1)
      expect(a.ji.length).toBeGreaterThanOrEqual(1)
      expect(a.dailyHexagram.number).toBeGreaterThanOrEqual(1)
      expect(a.dailyHexagram.number).toBeLessThanOrEqual(64)

      const combined = [
        a.lunarDate,
        a.solarTerm ?? '',
        a.nayin,
        a.duty,
        ...a.yi,
        ...a.ji,
      ].join('')
      expect(combined).not.toMatch(forbiddenSimp)
    }
  })
})
