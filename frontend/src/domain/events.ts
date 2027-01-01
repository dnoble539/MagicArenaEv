import type { Locale } from './locale'

export const CURRENCIES = ['GEMS', 'GOLD', 'EURO', 'DOLLAR'] as const

export type Currency = (typeof CURRENCIES)[number]

export interface Money {
  amount: number
  currency: Currency
}

export interface CashPrize extends Money {
  type: 'CASH'
  wins: number
}

export interface EventEntryPrize {
  type: 'EVENT_ENTRY'
  wins: number
  eventId: number
}

export type Prize = CashPrize | EventEntryPrize

export interface NewEvent {
  name: string
  maxWins: number
  maxLosses: number
  entryFee: Money
  prizes: Prize[]
}

export interface MagicEvent extends NewEvent {
  id: number
}

export interface WinCountProbability {
  wins: number
  probability: number
}

export interface EventEvaluation {
  eventId: number
  winProbability: number
  winCountProbabilities: WinCountProbability[]
  expectedPrizeValue: Money
  entryFee: Money
  expectedNetWinnings: Money
}

const nameCollator = (locale: Locale) => new Intl.Collator(locale, { numeric: true })

export function sortByName<T extends { name: string }>(items: readonly T[], locale: Locale): T[] {
  const collator = nameCollator(locale)
  return items.toSorted((a, b) => collator.compare(a.name, b.name))
}

/** Das Backend liefert Preise derselben Siegzahl in zufälliger Reihenfolge. */
export function sortPrizes(
  prizes: readonly Prize[],
  eventName: (eventId: number) => string,
  locale: Locale,
): Prize[] {
  const collator = nameCollator(locale)
  return prizes.toSorted((a, b) => {
    if (a.type === 'CASH' && b.type === 'CASH') {
      return CURRENCIES.indexOf(a.currency) - CURRENCIES.indexOf(b.currency) || a.amount - b.amount
    }
    if (a.type === 'EVENT_ENTRY' && b.type === 'EVENT_ENTRY') {
      return collator.compare(eventName(a.eventId), eventName(b.eventId))
    }
    return a.type === 'CASH' ? -1 : 1
  })
}

export function prizesByWins(event: Pick<NewEvent, 'maxWins' | 'prizes'>): Prize[][] {
  return Array.from({ length: event.maxWins + 1 }, (_, wins) =>
    event.prizes.filter((prize) => prize.wins === wins),
  )
}

/**
 * Währungen, die in die Währung der Startgebühr umgerechnet werden müssen. Ein Preis-Event zählt mit
 * seiner Startgebühr. Seine eigenen Preise zählen nicht, sie rechnet es selbst um.
 */
export function foreignCurrencies(
  entryFeeCurrency: Currency,
  prizes: readonly Prize[],
  eventById: (eventId: number) => MagicEvent | undefined,
): Currency[] {
  const used = new Set(
    prizes.map((prize) =>
      prize.type === 'CASH' ? prize.currency : eventById(prize.eventId)?.entryFee.currency,
    ),
  )
  return CURRENCIES.filter((currency) => currency !== entryFeeCurrency && used.has(currency))
}
