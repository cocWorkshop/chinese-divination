import { describe, it, expect } from 'vitest'
import fs from 'fs'
import path from 'path'
import { extractAnnualFortuneArray } from '../annualFortuneParser'
import { buildZiweiAnnualFortunePrompt } from '../annualFortunePrompts'

describe('Annual Fortune parser, ZiWei 12-palace prompt injection, and route reliability guard', () => {
  it('parses wrapped JSON objects, bare arrays, fenced markdown, and truncated arrays', () => {
    const wrapped = JSON.stringify({
      fortunes: [
        { year: 2020, age: 32, ganZhi: '庚子', theme: '穩守基業', fortune: '運勢平穩。' },
      ],
    })
    expect(extractAnnualFortuneArray(wrapped)).toHaveLength(1)

    const fenced = '```json\n[{"year":2021,"age":33,"ganZhi":"辛丑","theme":"蓄勢待發","fortune":"漸入佳境。"}]\n```'
    expect(extractAnnualFortuneArray(fenced)?.[0]?.year).toBe(2021)

    // Regression: truncated mid-array when LLM hits max_tokens must salvage every valid year object
    const truncated = `[
      {"year": 2020, "age": 32, "ganZhi": "庚子", "theme": "守正待時", "fortune": "流年平穩。"},
      {"year": 2021, "age": 33, "ganZhi": "辛丑", "theme": "破局革新", "fortune": "機會漸顯。"},
      {"year": 2022, "age": 34, "ganZhi": "壬寅"`
    const salvaged = extractAnnualFortuneArray(truncated)
    expect(salvaged).toHaveLength(2)
    expect(salvaged?.map(x => x.year)).toEqual([2020, 2021])

    // Empty output (e.g. reasoning ate all tokens) returns null so caller can retry cleanly
    expect(extractAnnualFortuneArray('')).toBeNull()
  })

  it('injects the real 12-palace star chart & natal SiHua into ZiWei annual fortune prompt (both Array and Record shapes)', () => {
    const { systemPrompt, userPrompt } = buildZiweiAnnualFortunePrompt({
      chartInfo: {
        fiveElementsClass: '水二局',
        soul: '祿存',
        body: '文昌',
        gender: '男',
        earthlyBranchOfSoulPalace: '戌',
        siHua: [
          { star: '貪狼', type: '祿', palace: '官祿' },
          { star: '太陰', type: '權', palace: '田宅' },
        ],
      },
      formation: { name: '殺破狼格', level: '中格' },
      palaces: [
        {
          name: '命宮',
          heavenlyStem: '戊',
          earthlyBranch: '戌',
          majorStars: [{ name: '破軍', brightness: '旺' }],
          decadal: { range: [2, 11] },
        },
        {
          name: '田宅宮',
          heavenlyStem: '乙',
          earthlyBranch: '丑',
          majorStars: [{ name: '太陰', brightness: '廟', mutagen: '權' }],
          decadal: { range: [32, 41] },
        },
      ],
      decadeInfo: {
        decadeIndex: 3,
        startYear: 2020,
        endYear: 2029,
        startAge: 32,
        endAge: 41,
        stem: '乙',
        branch: '丑',
        palace: '田宅宮',
      },
      decadeYears: [{ year: 2020, age: 32, earthlyBranch: '子' }],
      lang: 'zh-TW',
    })

    // Regression: previously input.palaces was completely ignored in userPrompt, forcing DeepSeek
    // to burn 10,000–18,000 reasoning tokens trying to reconstruct the 12 palaces and triggering 502s.
    expect(systemPrompt).toContain('{"fortunes": [...]}')
    expect(userPrompt).toContain('本命十二宫星曜')
    expect(userPrompt).toContain('命宮（戊戌）：主星 破軍[旺]')
    expect(userPrompt).toContain('田宅宮（乙丑）：主星 太陰[廟](化權)')
    expect(userPrompt).toContain('貪狼化祿(官祿)')
    expect(userPrompt).toContain('乙丑 (田宅宮)')
  })

  it('caps reasoningEffort to low (with reasoningEffort=off fallback retry) and supports force re-channel in route.ts', () => {
    const routePath = path.resolve(process.cwd(), 'src/app/api/readings/[id]/annual-fortune/route.ts')
    const routeSrc = fs.readFileSync(routePath, 'utf-8')

    expect(routeSrc).toContain("reasoningEffort: 'low'")
    expect(routeSrc).toContain("reasoningEffort: 'off'")
    expect(routeSrc).toContain("responseFormat: { type: 'json_object' }")
    expect(routeSrc).toContain('extractAnnualFortuneArray')
    expect(routeSrc).toContain('palaces: (readingData.palaces || ziweiChart.palaces)')
    expect(routeSrc).toContain('!force && Array.isArray(existingFortunesMap[decadeKey])')
  })
})
