import { describe, it, expect } from 'vitest'
import { calculatePersonalDailyAlmanac } from '../personalDailyAlmanac'

describe('calculatePersonalDailyAlmanac — authentic Ziping daily alignment', () => {
  it('returns null when birthDate is missing or malformed', () => {
    expect(calculatePersonalDailyAlmanac({})).toBeNull()
    expect(calculatePersonalDailyAlmanac({ birthDate: '' })).toBeNull()
    expect(calculatePersonalDailyAlmanac({ birthDate: 'not-a-date' })).toBeNull()
    expect(calculatePersonalDailyAlmanac({ birthDate: '1800-01-01' })).toBeNull()
  })

  it('computes deterministic Day Master, Ten God, Day Branch relation, and xi/ji from natal BaZi', () => {
    // 1988-09-17 Zi hour male -> golden fixture in this repo
    const res = calculatePersonalDailyAlmanac(
      {
        birthDate: '1988-09-17',
        birthTime: '子',
        gender: 'male',
        calendarType: 'solar',
      },
      new Date(2026, 11, 12, 12, 0, 0), // 2026-12-12 = 庚申日
    )

    expect(res).not.toBeNull()
    if (!res) return
    expect(res.todayGanZhi).toBe('庚申')
    expect(res.dayMaster).toMatch(/^[甲乙丙丁戊己庚辛壬癸][金木水火土]$/)
    expect(res.tenGod).toMatch(/^(比肩|劫財|食神|傷官|偏財|正財|七殺|正官|偏印|正印)$/)
    expect(['lucky', 'neutral', 'cautious']).toContain(res.mood)
    expect(res.xiZh.length).toBeGreaterThanOrEqual(2)
    expect(res.xiZh.length).toBeLessThanOrEqual(3)
    expect(res.jiZh.length).toBeGreaterThanOrEqual(2)
    expect(res.jiZh.length).toBeLessThanOrEqual(3)
    expect(res.xiEn.length).toBe(res.xiZh.length)
    expect(res.jiEn.length).toBe(res.jiZh.length)
  })

  it('detects Day Branch clash (寅申沖) and surfaces cautious guidance when natal Day Branch clashes with today', () => {
    // Find a date whose natal Day Branch is 寅 so 2026-12-12 (庚申日) triggers 寅申六沖
    // 1990-05-15 -> let's scan 12 consecutive days to guarantee hitting 寅 (clash), 巳 (combine), and 申 (fuyin)
    let sawClash = false
    let sawCombine = false
    let sawFuyin = false

    const targetToday = new Date(2026, 11, 12, 12, 0, 0) // 庚申日 (branch 申)
    for (let day = 1; day <= 15; day++) {
      const birthDate = `1990-05-${String(day).padStart(2, '0')}`
      const res = calculatePersonalDailyAlmanac(
        { birthDate, birthTime: '午', gender: 'female', calendarType: 'solar' },
        targetToday,
      )
      expect(res).not.toBeNull()
      if (!res) continue
      if (res.relation === 'clash') {
        sawClash = true
        expect(res.relationLabelZh).toBe('日支逢沖')
        expect(res.jiZh).toContain('重大決定')
      }
      if (res.relation === 'combine') {
        sawCombine = true
        expect(res.relationLabelZh).toBe('日支六合')
      }
      if (res.relation === 'fuyin') {
        sawFuyin = true
        expect(res.relationLabelZh).toBe('日支伏吟')
      }
    }

    expect(sawClash).toBe(true)
    expect(sawCombine).toBe(true)
    expect(sawFuyin).toBe(true)
  })

  it('supports lunar calendar birth profiles via Lunar→Solar conversion', () => {
    const res = calculatePersonalDailyAlmanac(
      {
        birthDate: '1990-04-21',
        birthTime: '巳',
        gender: 'female',
        calendarType: 'lunar',
      },
      new Date(2026, 11, 12, 12, 0, 0),
    )

    expect(res).not.toBeNull()
    expect(res?.todayGanZhi).toBe('庚申')
  })
})
