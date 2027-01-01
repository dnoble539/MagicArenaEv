import type { Currency, NewEvent, Prize } from './events'
import type { Locale } from './locale'
import { parseDecimal } from './numberInput'

/** Mit höheren Werten rechnet das Backend falsch, siehe „Regeln für Eingaben“ in plan.md. */
export const MAX_WINS = 15
export const MAX_LOSSES = 7

export interface CashDraft {
  id: number
  type: 'CASH'
  amount: string
  currency: Currency
}

export interface EventEntryDraft {
  id: number
  type: 'EVENT_ENTRY'
  eventId: number | undefined
}

export type PrizeDraft = CashDraft | EventEntryDraft

/** Eingaben im Formular. Zahlen bleiben Text in der Schreibweise der eingestellten Sprache. */
export interface EventDraft {
  name: string
  maxWins: string
  maxLosses: string
  entryFee: { amount: string; currency: Currency }
  /** Letzter gültiger Wert von `maxWins`, bestimmt die sichtbaren Zeilen. */
  shownMaxWins: number
  /** Index ist die Siegzahl. Enthält auch ausgeblendete Zeilen. */
  prizes: PrizeDraft[][]
}

export const initialDraft = (): EventDraft => ({
  name: '',
  maxWins: '7',
  maxLosses: '3',
  entryFee: { amount: '', currency: 'GEMS' },
  shownMaxWins: 7,
  prizes: Array.from({ length: MAX_WINS + 1 }, () => []),
})

/** Ganze Zahl von 1 bis `max`, sonst `undefined`. */
export function readCount(text: string, max: number): number | undefined {
  const count = /^\d+$/.test(text.trim()) ? Number(text) : 0
  return count >= 1 && count <= max ? count : undefined
}

export const withMaxWins = (draft: EventDraft, maxWins: string): EventDraft => ({
  ...draft,
  maxWins,
  shownMaxWins: readCount(maxWins, MAX_WINS) ?? draft.shownMaxWins,
})

export const visiblePrizes = (draft: EventDraft): PrizeDraft[][] =>
  draft.prizes.slice(0, draft.shownMaxWins + 1)

/** Siegzahlen mit Preisen, für die es gerade keine Zeile gibt. */
export const hiddenWins = (draft: EventDraft): number[] =>
  draft.prizes.flatMap((row, wins) => (wins > draft.shownMaxWins && row.length > 0 ? [wins] : []))

/**
 * Schreibt einen Betrag in der Schreibweise der Zielsprache. Der Wert bleibt immer gleich, auch
 * überzählige Nachkommastellen werden nicht gerundet. Unlesbares bleibt stehen.
 */
export function convertAmount(text: string, from: Locale, to: Locale): string {
  const parsed = parseDecimal(text, from)
  if (!parsed || parsed.value > Number.MAX_SAFE_INTEGER) return text
  const decimals = parsed.decimals === 0 ? 0 : Math.min(Math.max(parsed.decimals, 2), 100)
  return new Intl.NumberFormat(to, {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(parsed.value)
}

/** Ohne das würde „1.500“ beim Wechsel von Deutsch zu Englisch still zu 1,5. */
export function convertAmounts(draft: EventDraft, from: Locale, to: Locale): EventDraft {
  const convert = <T extends { amount: string }>(money: T): T => ({
    ...money,
    amount: convertAmount(money.amount, from, to),
  })
  return {
    ...draft,
    entryFee: convert(draft.entryFee),
    prizes: draft.prizes.map((row) =>
      row.map((prize) => (prize.type === 'CASH' ? convert(prize) : prize)),
    ),
  }
}

/** Setzt einen geprüften Entwurf voraus. Ohne Prüfung wird Unlesbares zu `NaN`, nie zu 0. */
export function toNewEvent(draft: EventDraft, locale: Locale): NewEvent {
  const read = (amount: string) => parseDecimal(amount, locale)?.value ?? NaN
  return {
    name: draft.name.trim(),
    maxWins: Number(draft.maxWins),
    maxLosses: Number(draft.maxLosses),
    entryFee: { amount: read(draft.entryFee.amount), currency: draft.entryFee.currency },
    prizes: toPrizes(draft, read),
  }
}

const toPrizes = (draft: EventDraft, read: (amount: string) => number): Prize[] =>
  visiblePrizes(draft).flatMap((row, wins) =>
    row.flatMap((prize): Prize[] => {
      if (prize.type === 'CASH') {
        return [{ type: 'CASH', wins, amount: read(prize.amount), currency: prize.currency }]
      }
      return prize.eventId === undefined
        ? []
        : [{ type: 'EVENT_ENTRY', wins, eventId: prize.eventId }]
    }),
  )

/** Die sichtbaren Preise eines unfertigen Entwurfs, ohne deren Beträge. */
export const draftPrizes = (draft: EventDraft): Prize[] => toPrizes(draft, () => NaN)
