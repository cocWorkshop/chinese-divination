import { describe, it, expect } from 'vitest'
import {
  AUSPICIOUS_QUERY_OPTIONS,
  getCurrentShichenIndex,
  getIsoWeekNumber,
  getPerpetualDayDetail,
  getPerpetualMonthGrid,
  getYearHolidayJumpOptions,
  shiftSolarDate,
  toTraditionalText,
} from '../perpetualAlmanac'

describe('perpetualAlmanac deterministic engine', () => {
  it('computes exact classical almanac details for 2026-12-16 matching traditional reference', () => {
    const d = getPerpetualDayDetail(2026, 12, 16)

    expect(d.dateKey).toBe('2026-12-16')
    expect(d.weekdayZh).toBe('星期三')
    expect(d.weekdayEn).toBe('Wednesday')
    expect(d.isoWeek).toBe(51)

    expect(d.lunarYearZh).toBe('二〇二六年')
    expect(d.zodiacYearZh).toBe('馬')
    expect(d.lunarMonthZh).toBe('冬月')
    expect(d.lunarDayZh).toBe('初八')

    expect(d.ganZhiYear).toBe('丙午')
    expect(d.ganZhiMonth).toBe('庚子')
    expect(d.ganZhiDay).toBe('甲子')
    expect(d.zodiacYearExact).toBe('馬')
    expect(d.zodiacMonth).toBe('鼠')
    expect(d.zodiacDay).toBe('鼠')

    expect(d.yi).toEqual([
      '交易',
      '進人口',
      '祭祀',
      '沐浴',
      '捕捉',
      '入殮',
      '除服',
      '成服',
      '安葬',
      '謝土',
      '啟鑽',
      '修墳',
    ])
    expect(d.ji).toEqual(['齋醮', '入宅', '修造', '動土', '破土'])

    expect(d.taiShen).toBe('占門碓 外東南')
    expect(d.jiShen).toEqual(['天恩', '天赦', '月恩', '四相', '官日', '敬安', '金匱'])
    expect(d.xiongSha).toEqual(['月建', '小時', '土府', '月厭', '地火'])
    expect(d.directions).toEqual({
      yangGui: '西南',
      yinGui: '東北',
      xi: '東北',
      fu: '正北',
      cai: '東北',
    })

    expect(d.pengZuGan).toBe('甲不開倉財物耗散')
    expect(d.pengZuZhi).toBe('子不問卜自惹禍殃')
    expect(d.naYin).toBe('海中金')
    expect(d.zhiXing).toBe('建')
    expect(d.chong).toBe('(戊午)馬')
    expect(d.sha).toBe('南')
    expect(d.tianShen).toBe('金匱')
    expect(d.tianShenType).toBe('黃道')
    expect(d.isHuangDao).toBe(true)

    expect(d.shichenList).toHaveLength(13)
    expect(d.shichenList[0]).toMatchObject({ ganZhi: '甲子', luck: '吉', timeRange: '00:00–00:59' })
    expect(d.shichenList[6]).toMatchObject({ ganZhi: '庚午', luck: '吉', timeRange: '11:00–12:59' })
    expect(d.shichenList[12]).toMatchObject({ ganZhi: '丙子', luck: '凶', timeRange: '23:00–23:59' })

    // Integrated Shao Yong Meihua date hexagram for the selected day
    expect(d.dailyHexagram.number).toBeGreaterThanOrEqual(1)
    expect(d.dailyHexagram.number).toBeLessThanOrEqual(64)
    expect(d.dailyHexagram.name.length).toBeGreaterThan(0)
    expect(d.dailyHexagram.symbol.length).toBeGreaterThan(0)
    expect(d.dailyHexagram.summary.length).toBeGreaterThan(0)
    expect(d.dailyHexagram.image.length).toBeGreaterThan(0)
  })

  it('handles leap lunar months and context-sensitive Traditional Chinese conversion cleanly', () => {
    const leap = getPerpetualDayDetail(2025, 7, 25)
    expect(leap.lunarMonthZh).toBe('閏六月')
    expect(leap.lunarDayZh).toBe('初一')

    expect(toTraditionalText('天后')).toBe('天后')
    expect(toTraditionalText('益后')).toBe('益後')
    expect(toTraditionalText('理发')).toBe('理髮')
    expect(toTraditionalText('谷雨')).toBe('穀雨')
    expect(toTraditionalText('阳错阴冲')).toBe('陽錯陰沖')

    // Ensure common simplified characters do not leak across a full year of almanac details
    const leakedSimpPattern = /[马龙鸡猪开动财进会斋仓盖订机闭车张挂产满补墙养执诸庙谢长货词讼灯医寿炉竖惊蛰学艺筑谷问断归闰处腊黄节无见贵时败复敌强圣风阴阳驱将触祸带还乡匮贼宝远护记临阵际关湿错废语妇树卫鱼闻鸟冲庆国劳诞万儿师党军]/
    for (let m = 1; m <= 12; m++) {
      const sample = getPerpetualDayDetail(2026, m, 15)
      const combined = [
        sample.lunarMonthZh,
        sample.lunarDayZh,
        sample.zodiacYearZh,
        sample.taiShen,
        sample.pengZuGan,
        sample.pengZuZhi,
        sample.naYin,
        sample.zhiXing,
        sample.chong,
        sample.sha,
        sample.tianShen,
        ...sample.yi,
        ...sample.ji,
        ...sample.jiShen,
        ...sample.xiongSha,
      ].join('')
      expect(combined).not.toMatch(leakedSimpPattern)
    }
  })

  it('builds a strictly fixed 42-cell (6x7) Sunday-first monthly grid with solar terms and auspicious-query highlights', () => {
    const cells = getPerpetualMonthGrid(2026, 12, '安葬')
    expect(cells).toHaveLength(42)
    // Short 28-day month (Feb 2026) and 6-week month (Aug 2026) both lock to 42 cells for zero height jump
    expect(getPerpetualMonthGrid(2026, 2)).toHaveLength(42)
    expect(getPerpetualMonthGrid(2026, 8)).toHaveLength(42)

    const dec16 = cells.find((c) => c.dateKey === '2026-12-16')
    expect(dec16).toBeDefined()
    expect(dec16?.inCurrentMonth).toBe(true)
    expect(dec16?.matchesQuery).toBe(true)
    expect(dec16?.lunarLabel).toBe('初八')

    const dec22 = cells.find((c) => c.dateKey === '2026-12-22')
    expect(dec22).toBeDefined()
    expect(dec22?.lunarLabel).toBe('冬至')
    expect(dec22?.lunarLabelKind).toBe('solarTerm')

    // Querying something absent on 2026-12-16 (like 入宅, which is in ji) does not mark it
    const cellsMoveIn = getPerpetualMonthGrid(2026, 12, '入宅')
    expect(cellsMoveIn.find((c) => c.dateKey === '2026-12-16')?.matchesQuery).toBe(false)
    expect(AUSPICIOUS_QUERY_OPTIONS.length).toBeGreaterThanOrEqual(10)
  })

  it('produces sorted festival & solar term jump targets for a solar year', () => {
    const jumps = getYearHolidayJumpOptions(2026)
    expect(jumps.some((j) => j.labelZh === '春節' && j.dateKey === '2026-02-17')).toBe(true)
    expect(jumps.some((j) => j.labelZh === '中秋節' && j.dateKey === '2026-09-25')).toBe(true)
    expect(jumps.some((j) => j.labelZh === '冬至' && j.dateKey === '2026-12-22')).toBe(true)
    expect(jumps.filter((j) => j.kind === 'solarTerm')).toHaveLength(24)

    for (let i = 1; i < jumps.length; i++) {
      expect(jumps[i].dateKey >= jumps[i - 1].dateKey).toBe(true)
    }
  })

  it('shifts solar dates safely across month/year boundaries and maps hours to Shichen indices', () => {
    expect(shiftSolarDate(2026, 12, 31, 1)).toEqual({ year: 2027, month: 1, day: 1 })
    expect(shiftSolarDate(2026, 1, 1, -1)).toEqual({ year: 2025, month: 12, day: 31 })
    expect(shiftSolarDate(1900, 1, 1, -5)).toEqual({ year: 1900, month: 1, day: 1 })
    expect(shiftSolarDate(2100, 12, 31, 5)).toEqual({ year: 2100, month: 12, day: 31 })

    expect(getIsoWeekNumber(2026, 12, 16)).toBe(51)
    expect(getCurrentShichenIndex(0)).toBe(0)
    expect(getCurrentShichenIndex(1)).toBe(1)
    expect(getCurrentShichenIndex(11)).toBe(6)
    expect(getCurrentShichenIndex(12)).toBe(6)
    expect(getCurrentShichenIndex(23)).toBe(12)
  })
})
