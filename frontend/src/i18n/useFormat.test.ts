import { describe, expect, it } from 'vitest'
import { withSetup } from '@/test/render'
import type { Locale } from '@/domain/locale'
import { useFormat } from './useFormat'

const format = (locale: Locale) => withSetup(() => useFormat(), { locale })
const plain = (text: string) => text.replaceAll('\u00a0', ' ')

describe('useFormat', () => {
  it('writes amounts without needless decimals', () => {
    expect(format('de').amount(5000)).toBe('5.000')
    expect(format('de').amount(819.5)).toBe('819,50')
    expect(format('en').amount(1234567.89)).toBe('1,234,567.89')
  })

  it('writes signed amounts with a real minus sign', () => {
    expect(format('de').signedAmount(338.36)).toBe('+338,36')
    expect(format('de').signedAmount(-680.47)).toBe('−680,47')
    expect(format('en').signedAmount(0)).toBe('0')
  })

  it('writes probabilities with one decimal', () => {
    expect(plain(format('de').probability(0.25, 0.5))).toBe('25,0 %')
    expect(format('en').probability(0.117188, 0.5)).toBe('11.7%')
  })

  it('does not round a possible result down to zero', () => {
    expect(plain(format('de').probability(0.0004, 0.5))).toBe('< 0,1 %')
    expect(format('en').probability(0.000001, 0.5)).toBe('< 0.1%')
  })

  it('shows a zero only if the result is impossible, the backend rounds to 6 decimals', () => {
    expect(plain(format('de').probability(0, 0.07))).toBe('< 0,1 %')
    expect(plain(format('de').probability(0, 0))).toBe('0,0 %')
    expect(plain(format('de').probability(0, 1))).toBe('0,0 %')
  })

  it('writes win rates without needless decimals', () => {
    expect(plain(format('de').winRate(0.5))).toBe('50 %')
    expect(format('en').winRate(0.575)).toBe('57.5%')
  })

  it('joins names as a sentence', () => {
    expect(format('de').list(['Gold', 'Euro'])).toBe('Gold und Euro')
  })
})
