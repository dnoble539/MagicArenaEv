import { describe, expect, it } from 'vitest'
import {
  convertAmount,
  convertAmounts,
  draftPrizes,
  hiddenWins,
  initialDraft,
  toNewEvent,
  visiblePrizes,
  withMaxWins,
} from './eventDraft'
import type { EventDraft, PrizeDraft } from './eventDraft'
import { foreignCurrencies } from './events'
import type { Currency, MagicEvent } from './events'

let id = 0
const cash = (amount: string, currency: Currency = 'GEMS'): PrizeDraft => ({
  id: ++id,
  type: 'CASH',
  amount,
  currency,
})
const entry = (eventId?: number): PrizeDraft => ({ id: ++id, type: 'EVENT_ENTRY', eventId })

/** Entwurf mit Preisen je Siegzahl, z. B. `{ 3: [cash('100')] }`. */
const draftWith = (
  prizes: Record<number, PrizeDraft[]> = {},
  overrides: Partial<EventDraft> = {},
): EventDraft => {
  const draft = { ...initialDraft(), name: 'Quick Draft', ...overrides }
  return { ...draft, prizes: draft.prizes.map((row, wins) => prizes[wins] ?? row) }
}

describe('initialDraft', () => {
  it('starts with the most common event: 7 wins, 3 losses, gems', () => {
    expect(initialDraft()).toMatchObject({
      name: '',
      maxWins: '7',
      maxLosses: '3',
      entryFee: { amount: '', currency: 'GEMS' },
    })
    expect(visiblePrizes(initialDraft())).toEqual([[], [], [], [], [], [], [], []])
  })
})

describe('withMaxWins', () => {
  it.each([
    ['1', 2],
    ['5', 6],
    ['15', 16],
    [' 9 ', 10],
  ])('"%s" shows %d rows', (text, rows) => {
    const draft = withMaxWins(initialDraft(), text)
    expect(draft.maxWins).toBe(text)
    expect(visiblePrizes(draft)).toHaveLength(rows)
  })

  it.each(['', ' ', '0', '16', '-3', '2,5', 'abc'])('"%s" keeps the last valid rows', (text) => {
    const draft = withMaxWins(withMaxWins(initialDraft(), '5'), text)
    expect(draft.maxWins).toBe(text)
    expect(visiblePrizes(draft)).toHaveLength(6)
  })

  it('hides prizes above the maximum and brings them back', () => {
    const before = draftWith({ 2: [cash('10')], 6: [cash('60')], 7: [cash('70'), cash('7')] })
    const fewer = withMaxWins(before, '5')
    expect(hiddenWins(before)).toEqual([])
    expect(hiddenWins(fewer)).toEqual([6, 7])
    expect(visiblePrizes(fewer).flat()).toHaveLength(1)
    expect(visiblePrizes(withMaxWins(fewer, '7'))).toEqual(visiblePrizes(before))
  })
})

describe('convertAmount', () => {
  it.each([
    ['1500', 'de', 'de', '1.500'],
    ['1500', 'en', 'en', '1,500'],
    ['1.500', 'en', 'en', '1.50'],
    ['1.500', 'de', 'en', '1,500'],
    ['1,500', 'en', 'de', '1.500'],
    ['1.500', 'en', 'de', '1,50'],
    ['0,25', 'de', 'en', '0.25'],
    [' 12,5 ', 'de', 'de', '12,50'],
    ['0', 'de', 'en', '0'],
  ] as const)('"%s" from %s to %s is "%s"', (text, from, to, expected) => {
    expect(convertAmount(text, from, to)).toBe(expected)
  })

  it('never rounds, even if there are too many decimal places', () => {
    expect(convertAmount('1,555', 'de', 'en')).toBe('1.555')
    expect(convertAmount('1.5555', 'en', 'de')).toBe('1,5555')
  })

  it.each(['', 'abc', '1.50.0', '99999999999999999999'])('leaves "%s" as it is', (text) => {
    expect(convertAmount(text, 'de', 'en')).toBe(text)
  })
})

describe('convertAmounts', () => {
  it('keeps every value when the language changes, also in hidden rows', () => {
    const german = withMaxWins(
      draftWith(
        { 0: [cash('1.500'), entry(4)], 7: [cash('2,5', 'EURO')] },
        { entryFee: { amount: '10.000', currency: 'GOLD' } },
      ),
      '5',
    )
    const english = convertAmounts(german, 'de', 'en')
    expect(english.entryFee).toEqual({ amount: '10,000', currency: 'GOLD' })
    expect(english.prizes[0]).toMatchObject([{ amount: '1,500' }, { eventId: 4 }])
    expect(english.prizes[7]).toMatchObject([{ amount: '2.50', currency: 'EURO' }])
    expect(toNewEvent(withMaxWins(english, '7'), 'en')).toEqual(
      toNewEvent(withMaxWins(german, '7'), 'de'),
    )
  })
})

describe('toNewEvent', () => {
  it('builds the request with numbers and a trimmed name', () => {
    const draft = draftWith(
      { 0: [cash('1.500')], 3: [cash('2,5', 'EURO'), entry(5)] },
      {
        name: '  Quick Draft ',
        maxLosses: ' 2 ',
        entryFee: { amount: '0', currency: 'GOLD' },
      },
    )
    expect(toNewEvent(draft, 'de')).toEqual({
      name: 'Quick Draft',
      maxWins: 7,
      maxLosses: 2,
      entryFee: { amount: 0, currency: 'GOLD' },
      prizes: [
        { type: 'CASH', wins: 0, amount: 1500, currency: 'GEMS' },
        { type: 'CASH', wins: 3, amount: 2.5, currency: 'EURO' },
        { type: 'EVENT_ENTRY', wins: 3, eventId: 5 },
      ],
    })
  })

  it('leaves out hidden prizes', () => {
    const draft = withMaxWins(draftWith({ 5: [cash('50')], 6: [cash('60')] }), '5')
    expect(toNewEvent(draft, 'de')).toMatchObject({
      maxWins: 5,
      prizes: [{ wins: 5, amount: 50 }],
    })
  })
})

describe('draftPrizes', () => {
  const events = new Map([
    [1, { entryFee: { amount: 1500, currency: 'GEMS' } } as MagicEvent],
    [2, { entryFee: { amount: 20, currency: 'DOLLAR' } } as MagicEvent],
  ])
  const foreign = (draft: EventDraft) =>
    foreignCurrencies(draft.entryFee.currency, draftPrizes(draft), (key) => events.get(key))

  it('is empty as long as everything uses the currency of the entry fee', () => {
    expect(foreign(draftWith({ 1: [cash('10'), entry(1), entry()] }))).toEqual([])
  })

  it('names currencies of cash prizes and of prize events, even without an amount', () => {
    expect(foreign(draftWith({ 1: [cash('', 'EURO')], 2: [entry(2)] }))).toEqual(['EURO', 'DOLLAR'])
  })

  it('compares with the current currency of the entry fee', () => {
    const draft = draftWith(
      { 1: [cash('10', 'EURO')] },
      { entryFee: { amount: '5', currency: 'EURO' } },
    )
    expect(foreign(draft)).toEqual([])
  })

  it('ignores hidden prizes', () => {
    expect(foreign(withMaxWins(draftWith({ 7: [cash('200', 'EURO')] }), '6'))).toEqual([])
  })
})
