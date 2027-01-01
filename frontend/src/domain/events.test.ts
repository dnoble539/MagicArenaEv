import { describe, expect, it } from 'vitest'
import { foreignCurrencies, prizesByWins, sortByName, sortPrizes } from './events'
import type { MagicEvent, Prize } from './events'

const event = (id: number, name: string, overrides: Partial<MagicEvent> = {}): MagicEvent => ({
  id,
  name,
  maxWins: 7,
  maxLosses: 3,
  entryFee: { amount: 1500, currency: 'GEMS' },
  prizes: [],
  ...overrides,
})

describe('sortByName', () => {
  it('sorts alphabetically, ignoring case and respecting umlauts', () => {
    const names = ['Zweikampf', 'premier Draft', 'Übung', 'Arena Direct', 'Pioneer Event']
    const sorted = sortByName(
      names.map((name, index) => event(index, name)),
      'de',
    )
    expect(sorted.map((e) => e.name)).toEqual([
      'Arena Direct',
      'Pioneer Event',
      'premier Draft',
      'Übung',
      'Zweikampf',
    ])
  })

  it('sorts numbers by value and keeps the input untouched', () => {
    const input = [event(1, 'Day 10'), event(2, 'Day 2')]
    expect(sortByName(input, 'en').map((e) => e.name)).toEqual(['Day 2', 'Day 10'])
    expect(input.map((e) => e.name)).toEqual(['Day 10', 'Day 2'])
  })
})

describe('sortPrizes', () => {
  it('puts cash before events, then sorts by currency and amount or name', () => {
    const names = new Map([
      [4, 'Day 2'],
      [5, 'Championship'],
    ])
    const prizes: Prize[] = [
      { type: 'EVENT_ENTRY', wins: 7, eventId: 4 },
      { type: 'CASH', wins: 7, amount: 200, currency: 'GEMS' },
      { type: 'CASH', wins: 7, amount: 5, currency: 'DOLLAR' },
      { type: 'EVENT_ENTRY', wins: 7, eventId: 5 },
      { type: 'CASH', wins: 7, amount: 100, currency: 'GEMS' },
    ]
    expect(sortPrizes(prizes, (id) => names.get(id) ?? '', 'en')).toEqual([
      prizes[4],
      prizes[1],
      prizes[2],
      prizes[3],
      prizes[0],
    ])
  })
})

describe('prizesByWins', () => {
  it('returns one entry for every win count from 0 to the maximum', () => {
    const prize: Prize = { type: 'CASH', wins: 2, amount: 100, currency: 'GEMS' }
    expect(prizesByWins(event(1, 'Draft', { maxWins: 3, prizes: [prize] }))).toEqual([
      [],
      [],
      [prize],
      [],
    ])
  })
})

describe('foreignCurrencies', () => {
  const euroEvent = event(4, 'Euro', { entryFee: { amount: 1, currency: 'EURO' } })
  const eventById = (id: number) => (id === 4 ? euroEvent : undefined)

  it('lists every currency that differs from the entry fee once', () => {
    const prizes: Prize[] = [
      { type: 'CASH', wins: 1, amount: 1, currency: 'GEMS' },
      { type: 'CASH', wins: 2, amount: 1, currency: 'GOLD' },
      { type: 'CASH', wins: 3, amount: 2, currency: 'GOLD' },
    ]
    expect(foreignCurrencies('GEMS', prizes, eventById)).toEqual(['GOLD'])
  })

  it('looks at the entry fee currency of prize events', () => {
    const prizes: Prize[] = [{ type: 'EVENT_ENTRY', wins: 1, eventId: 4 }]
    expect(foreignCurrencies('GEMS', prizes, eventById)).toEqual(['EURO'])
    expect(foreignCurrencies('EURO', prizes, eventById)).toEqual([])
  })

  it('leaves out the prizes of prize events, they are converted by the prize event itself', () => {
    const gold: Prize = { type: 'CASH', wins: 1, amount: 1, currency: 'GOLD' }
    const prizeEvent = event(6, 'Day 2', { prizes: [gold] })
    expect(
      foreignCurrencies('GEMS', [{ type: 'EVENT_ENTRY', wins: 1, eventId: 6 }], () => prizeEvent),
    ).toEqual([])
  })

  it('ignores prize events that are not known', () => {
    expect(
      foreignCurrencies('GEMS', [{ type: 'EVENT_ENTRY', wins: 1, eventId: 99 }], eventById),
    ).toEqual([])
  })
})
