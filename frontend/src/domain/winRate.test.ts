import { describe, expect, it } from 'vitest'
import { parseWinRate, toProbability } from './winRate'

describe('parseWinRate', () => {
  it.each([
    ['0', 0],
    ['50', 50],
    ['57,5', 57.5],
    ['100', 100],
    ['50,0', 50],
  ])('accepts %s', (text, percent) => {
    expect(parseWinRate(text, 'de')).toBe(percent)
  })

  it.each(['', 'abc', '-1', '100,1', '101', '57,25'])('rejects "%s"', (text) => {
    expect(parseWinRate(text, 'de')).toBeUndefined()
  })
})

describe('toProbability', () => {
  it('has no floating point noise for any allowed value', () => {
    expect(toProbability(0.7)).toBe(0.007)
    expect(toProbability(57)).toBe(0.57)
    for (let tenths = 0; tenths <= 1000; tenths++) {
      expect(String(toProbability(tenths / 10)).length).toBeLessThanOrEqual(5)
    }
  })
})
