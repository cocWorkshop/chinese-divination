import { describe, it, expect } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'
import {
  parsePredictionTimeline,
  sortKeyPredictionsChronologically,
  type KeyPredictionLike,
} from '../keyPredictions'

describe('keyPredictions chronological sorting', () => {
  it('parses Chinese & English single ages, age ranges, single years, year ranges, and life stages', () => {
    expect(parsePredictionTimeline('38歲（2026年，當前）')).toEqual({
      startYear: 2026,
      endYear: 2026,
      startAge: 38,
      endAge: 38,
      stageAge: null,
    })

    expect(parsePredictionTimeline('46-50歲（2034-2038年）')).toEqual({
      startYear: 2034,
      endYear: 2038,
      startAge: 46,
      endAge: 50,
      stageAge: null,
    })

    expect(parsePredictionTimeline('Age 28-32 (2016-2020)')).toEqual({
      startYear: 2016,
      endYear: 2020,
      startAge: 28,
      endAge: 32,
      stageAge: null,
    })

    // Must not confuse 4-digit year as an age
    expect(parsePredictionTimeline('2027年流年')).toEqual({
      startYear: 2027,
      endYear: 2027,
      startAge: null,
      endAge: null,
      stageAge: null,
    })

    expect(parsePredictionTimeline('晚年運勢')).toEqual({
      startYear: null,
      endYear: null,
      startAge: null,
      endAge: null,
      stageAge: 70,
    })
  })

  it('sorts out-of-order BaZi / ZiWei keyPredictions strictly from earliest to latest without mutating input', () => {
    const raw: KeyPredictionLike[] = [
      { age: '38歲（2026年，當前）', event: '事業轉折' },
      { age: '46-50歲（2034-2038年）', event: '財富積累高峰' },
      { age: '28-30歲（2016-2018年）', event: '早年定基' },
      { age: '32歲（2020年）', event: '婚姻或合作機緣' },
    ]
    const snapshot = raw.map((x) => x.age)

    const sorted = sortKeyPredictionsChronologically(raw)

    expect(sorted.map((x) => x.age)).toEqual([
      '28-30歲（2016-2018年）',
      '32歲（2020年）',
      '38歲（2026年，當前）',
      '46-50歲（2034-2038年）',
    ])
    // Original array is untouched
    expect(raw.map((x) => x.age)).toEqual(snapshot)
  })

  it('normalizes mixed year-only, age-only, and age+year entries onto one unified timeline', () => {
    const mixed: KeyPredictionLike[] = [
      { age: '2030年', event: 'Event D (42歲)' },
      { age: '35歲', event: 'Event B (2023年)' },
      { age: '38歲（2026年）', event: 'Event C (anchors birthYear=1988)' },
      { age: '2020年', event: 'Event A (32歲)' },
    ]

    const sorted = sortKeyPredictionsChronologically(mixed)
    expect(sorted.map((x) => x.age)).toEqual([
      '2020年',
      '35歲',
      '38歲（2026年）',
      '2030年',
    ])
  })

  it('supports ageRange field, English labels, life-stage fallback, and stable tie-breaking', () => {
    const items: KeyPredictionLike[] = [
      { ageRange: '晚年', event: 'Later years' },
      { ageRange: 'Age 35-40', event: 'Span starting at 35' },
      { ageRange: 'Age 35', event: 'Exact 35 A' },
      { ageRange: 'Age 35', event: 'Exact 35 B' },
      { ageRange: '早年', event: 'Early years' },
      { ageRange: '特別提示', event: 'Unparsed stays last' },
    ]

    const sorted = sortKeyPredictionsChronologically(items)
    expect(sorted.map((x) => x.event)).toEqual([
      'Early years',
      'Exact 35 A',
      'Exact 35 B',
      'Span starting at 35',
      'Later years',
      'Unparsed stays last',
    ])
  })

  it('enforces chronological sorting across prompts/schemas, BaZi & ZiWei merge(), and frontend renderers', () => {
    const readSrc = (rel: string) => fs.readFileSync(path.resolve(process.cwd(), rel), 'utf-8')

    expect(readSrc('src/app/api/divination/schemas/bazi.schema.ts')).toContain('由早到晚顺序排列')
    expect(readSrc('src/app/api/divination/schemas/ziwei.schema.ts')).toContain('由早到晚顺序排列')
    expect(readSrc('src/app/api/divination/handlers/personal/bazi.ts')).toContain('sortKeyPredictionsChronologically')
    expect(readSrc('src/app/api/divination/handlers/personal/ziwei.ts')).toContain('sortKeyPredictionsChronologically')
    expect(readSrc('src/components/results/StreamingKeyPredictions.tsx')).toContain('sortKeyPredictionsChronologically')
    expect(readSrc('src/components/results/ZiweiResult.tsx')).toContain('sortKeyPredictionsChronologically')
  })
})
