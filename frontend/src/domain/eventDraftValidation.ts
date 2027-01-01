import { MAX_LOSSES, MAX_WINS, readCount, visiblePrizes } from './eventDraft'
import type { EventDraft, PrizeDraft } from './eventDraft'
import type { Locale } from './locale'
import { parseDecimal } from './numberInput'

const MAX_NAME_LENGTH = 255
const MAX_AMOUNT = 999_999_999
const MAX_DECIMALS = 2

export type DraftField = 'maxWins' | 'maxLosses' | 'entryFee' | 'name' | `prize-${number}`

export const prizeField = (id: number): DraftField => `prize-${id}`

export interface DraftProblem {
  key:
    | 'integerRange'
    | 'nameMissing'
    | 'nameTooLong'
    | 'entryFeeInvalid'
    | 'prizeInvalid'
    | 'tooManyDecimals'
    | 'amountTooHigh'
    | 'eventMissing'
    | 'duplicatePrize'
  params?: Record<string, number>
}

export interface DraftError extends DraftProblem {
  field: DraftField
}

/** Alle Fehler der sichtbaren Felder in der Reihenfolge der Seite. */
export function validateDraft(draft: EventDraft, locale: Locale): DraftError[] {
  const errors: DraftError[] = []
  const report = (field: DraftField, problem: DraftProblem | undefined) => {
    if (problem) errors.push({ field, ...problem })
  }

  report('maxWins', countProblem(draft.maxWins, MAX_WINS))
  report('maxLosses', countProblem(draft.maxLosses, MAX_LOSSES))
  report('entryFee', amountProblem(draft.entryFee.amount, locale, 'entryFeeInvalid'))
  report('name', nameProblem(draft.name))
  for (const row of visiblePrizes(draft)) {
    const seen = new Set<string>()
    for (const prize of row) {
      const value = comparableValue(prize, locale)
      const duplicate = seen.has(value) ? ({ key: 'duplicatePrize' } as const) : undefined
      report(prizeField(prize.id), prizeProblem(prize, locale) ?? duplicate)
      seen.add(value)
    }
  }
  return errors
}

const countProblem = (text: string, max: number): DraftProblem | undefined =>
  readCount(text, max) === undefined ? { key: 'integerRange', params: { min: 1, max } } : undefined

function nameProblem(name: string): DraftProblem | undefined {
  const { length } = name.trim()
  if (length === 0) return { key: 'nameMissing' }
  return length > MAX_NAME_LENGTH
    ? { key: 'nameTooLong', params: { max: MAX_NAME_LENGTH, length } }
    : undefined
}

function prizeProblem(prize: PrizeDraft, locale: Locale): DraftProblem | undefined {
  if (prize.type === 'CASH') return amountProblem(prize.amount, locale, 'prizeInvalid')
  return prize.eventId === undefined ? { key: 'eventMissing' } : undefined
}

function amountProblem(
  text: string,
  locale: Locale,
  invalid: 'entryFeeInvalid' | 'prizeInvalid',
): DraftProblem | undefined {
  const amount = parseDecimal(text, locale)
  // Eine Startgebühr von 0 ist erlaubt, ein Preis von 0 wäre keiner.
  if (!amount || (amount.value === 0 && invalid === 'prizeInvalid')) return { key: invalid }
  if (amount.decimals > MAX_DECIMALS) {
    return { key: 'tooManyDecimals', params: { max: MAX_DECIMALS } }
  }
  return amount.value > MAX_AMOUNT
    ? { key: 'amountTooHigh', params: { max: MAX_AMOUNT } }
    : undefined
}

/** Nach Zahlenwert: „1500“ und „1.500,00“ sind derselbe Preis. */
const comparableValue = (prize: PrizeDraft, locale: Locale): string =>
  prize.type === 'CASH'
    ? [parseDecimal(prize.amount, locale)?.value, prize.currency].join()
    : `event ${String(prize.eventId)}`
