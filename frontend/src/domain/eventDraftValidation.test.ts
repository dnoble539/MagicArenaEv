import { describe, expect, it } from 'vitest'
import { initialDraft, withMaxWins } from './eventDraft'
import type { EventDraft, PrizeDraft } from './eventDraft'
import { validateDraft } from './eventDraftValidation'
import type { Currency } from './events'

const cash = (id: number, amount: string, currency: Currency = 'GEMS'): PrizeDraft => ({
  id,
  type: 'CASH',
  amount,
  currency,
})
const entry = (id: number, eventId?: number): PrizeDraft => ({ id, type: 'EVENT_ENTRY', eventId })

const valid = (overrides: Partial<EventDraft> = {}): EventDraft => ({
  ...initialDraft(),
  name: 'Quick Draft',
  entryFee: { amount: '1.500', currency: 'GEMS' },
  ...overrides,
})
const withPrizes = (wins: number, ...row: PrizeDraft[]): EventDraft => {
  const draft = valid()
  return { ...draft, prizes: draft.prizes.map((old, index) => (index === wins ? row : old)) }
}

describe('validateDraft', () => {
  it('accepts an event without prizes', () => {
    expect(validateDraft(valid(), 'de')).toEqual([])
  })

  it('reports what is missing at the start, in the order of the page', () => {
    expect(validateDraft(initialDraft(), 'de')).toEqual([
      { field: 'entryFee', key: 'entryFeeInvalid' },
      { field: 'name', key: 'nameMissing' },
    ])
  })

  describe.each([
    ['maxWins', 15],
    ['maxLosses', 7],
  ] as const)('%s', (field, max) => {
    it.each(['1', String(max), ` ${max} `])('accepts "%s"', (text) => {
      expect(validateDraft(valid({ [field]: text }), 'de')).toEqual([])
    })

    it.each(['', ' ', '0', String(max + 1), '-1', '2,5', '2.0', '1e1', 'drei'])(
      'rejects "%s"',
      (text) => {
        expect(validateDraft(valid({ [field]: text }), 'de')).toEqual([
          { field, key: 'integerRange', params: { min: 1, max } },
        ])
      },
    )
  })

  describe('name', () => {
    it.each(['', '   '])('rejects "%s"', (name) => {
      expect(validateDraft(valid({ name }), 'de')).toEqual([{ field: 'name', key: 'nameMissing' }])
    })

    it('allows 255 characters, not counting spaces at the edges', () => {
      expect(validateDraft(valid({ name: ` ${'x'.repeat(255)} ` }), 'de')).toEqual([])
      expect(validateDraft(valid({ name: 'x'.repeat(256) }), 'de')).toEqual([
        { field: 'name', key: 'nameTooLong', params: { max: 255, length: 256 } },
      ])
    })
  })

  describe('entry fee', () => {
    const fee = (amount: string, locale: 'de' | 'en' = 'de') =>
      validateDraft(valid({ entryFee: { amount, currency: 'GEMS' } }), locale)

    it.each(['0', '1500', '1.500', '0,25', '2,50', '2,500', '999.999.999'])(
      'accepts "%s"',
      (amount) => {
        expect(fee(amount)).toEqual([])
      },
    )

    it.each(['', ' ', '-5', 'abc', '1..5'])('rejects "%s"', (amount) => {
      expect(fee(amount)).toEqual([{ field: 'entryFee', key: 'entryFeeInvalid' }])
    })

    it('allows at most two decimal places', () => {
      expect(fee('0,125')).toEqual([
        { field: 'entryFee', key: 'tooManyDecimals', params: { max: 2 } },
      ])
    })

    it.each(['1.000.000.000', '999.999.999,01'])('"%s" is too high', (amount) => {
      expect(fee(amount)).toEqual([
        { field: 'entryFee', key: 'amountTooHigh', params: { max: 999_999_999 } },
      ])
    })

    it('reads numbers in the language of the page', () => {
      expect(fee('1.555', 'de')).toEqual([])
      expect(fee('1.555', 'en')).toMatchObject([{ key: 'tooManyDecimals' }])
    })
  })

  describe('prizes', () => {
    it.each(['', '0', '0,00', '-1', 'abc'])('rejects the cash amount "%s"', (amount) => {
      expect(validateDraft(withPrizes(3, cash(1, amount)), 'de')).toEqual([
        { field: 'prize-1', key: 'prizeInvalid' },
      ])
    })

    it('applies the limits of the entry fee to cash prizes', () => {
      const draft = withPrizes(3, cash(1, '1,005'), cash(2, '1000000000'), cash(3, '0,01'))
      expect(validateDraft(draft, 'de')).toMatchObject([
        { field: 'prize-1', key: 'tooManyDecimals' },
        { field: 'prize-2', key: 'amountTooHigh' },
      ])
    })

    it('needs a chosen event', () => {
      expect(validateDraft(withPrizes(0, entry(1, 4), entry(2)), 'de')).toEqual([
        { field: 'prize-2', key: 'eventMissing' },
      ])
    })

    it('reports duplicates at the second one, comparing the value and not the text', () => {
      const draft = withPrizes(
        3,
        cash(1, '1500'),
        cash(2, '1500', 'GOLD'),
        cash(3, '1.500,00'),
        entry(4, 9),
        entry(5, 8),
        entry(6, 9),
      )
      expect(validateDraft(draft, 'de')).toEqual([
        { field: 'prize-3', key: 'duplicatePrize' },
        { field: 'prize-6', key: 'duplicatePrize' },
      ])
    })

    it('reports unfinished prizes as unfinished, not as duplicates', () => {
      const draft = withPrizes(3, cash(1, ''), cash(2, ''), entry(3), entry(4))
      expect(validateDraft(draft, 'de').map((error) => error.key)).toEqual([
        'prizeInvalid',
        'prizeInvalid',
        'eventMissing',
        'eventMissing',
      ])
    })

    it('allows the same prize for different win counts', () => {
      const draft = withPrizes(3, cash(1, '50'))
      draft.prizes[4] = [cash(2, '50')]
      expect(validateDraft(draft, 'de')).toEqual([])
    })

    it('ignores hidden prizes until they are visible again', () => {
      const hidden = withMaxWins(withPrizes(6, cash(1, 'abc')), '5')
      expect(validateDraft(hidden, 'de')).toEqual([])
      expect(validateDraft(withMaxWins(hidden, '6'), 'de')).toHaveLength(1)
    })

    it('checks the rows still shown while max. wins is invalid', () => {
      const draft = withMaxWins(withPrizes(6, cash(1, 'abc')), '')
      expect(validateDraft(draft, 'de').map((error) => error.field)).toEqual(['maxWins', 'prize-1'])
    })
  })
})
