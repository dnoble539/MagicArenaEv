import { describe, expect, it } from 'vitest'
import { formatForInput, parseDecimal } from './numberInput'

describe('parseDecimal', () => {
  it.each([
    ['1500', 'de', 1500],
    ['1.500', 'de', 1500],
    ['1.500', 'en', 1.5],
    ['1,500', 'en', 1500],
    ['1,500', 'de', 1.5],
    ['1.234.567,89', 'de', 1234567.89],
    ['1,234,567.89', 'en', 1234567.89],
    ['57,5', 'de', 57.5],
    ['57.5', 'de', 57.5],
    ['57,5', 'en', 57.5],
    ['0.500', 'de', 0.5],
    ['0,500', 'en', 0.5],
    [' 7 ', 'de', 7],
    ['0', 'en', 0],
  ] as const)('reads %s in %s as %d', (text, locale, value) => {
    expect(parseDecimal(text, locale)?.value).toBe(value)
  })

  it.each([
    '',
    ' ',
    'abc',
    '-5',
    '1e3',
    '1..5',
    '1.50.0',
    '12.34.567',
    '0.500.000',
    ',',
    '5,',
    '1 500',
    '٣',
  ])('rejects "%s"', (text) => {
    expect(parseDecimal(text, 'de')).toBeUndefined()
  })

  it('counts significant decimal places', () => {
    expect(parseDecimal('1,50', 'de')?.decimals).toBe(1)
    expect(parseDecimal('1,555', 'de')?.decimals).toBe(3)
    expect(parseDecimal('10', 'de')?.decimals).toBe(0)
    expect(parseDecimal('0,00', 'de')?.decimals).toBe(0)
  })
})

describe('formatForInput', () => {
  it.each([
    [1500, 'de', '1.500'],
    [1500, 'en', '1,500'],
    [57.5, 'de', '57,5'],
    [0.25, 'en', '0.25'],
  ] as const)('writes %d in %s as %s', (value, locale, text) => {
    expect(formatForInput(value, locale)).toBe(text)
  })

  it.each(['de', 'en'] as const)('can be read back in %s', (locale) => {
    for (const value of [0, 1.5, 999, 1500, 12345.67, 999999999]) {
      expect(parseDecimal(formatForInput(value, locale), locale)?.value).toBe(value)
    }
  })
})
