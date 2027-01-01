import type { Locale } from './locale'

export interface ParsedDecimal {
  value: number
  decimals: number
}

const SEPARATORS = {
  de: { group: '.', decimal: ',' },
  en: { group: ',', decimal: '.' },
} as const

/**
 * Liest eine nicht negative Zahl in der Schreibweise der Sprache: „1.500“ ist deutsch 1500 und
 * englisch 1,5. Ein Trennzeichen der anderen Sprache wird nur akzeptiert, wenn es eindeutig ist
 * („57.5“ und „0.500“ können auch im Deutschen kein Tausenderpunkt sein).
 */
export function parseDecimal(text: string, locale: Locale): ParsedDecimal | undefined {
  const { group, decimal } = SEPARATORS[locale]
  const trimmed = text.trim()
  const plain = new RegExp(`^\\d+(?:\\${decimal}\\d+)?$`)
  const grouped = new RegExp(`^[1-9]\\d{0,2}(?:\\${group}\\d{3})+(?:\\${decimal}\\d+)?$`)
  const foreign = new RegExp(`^\\d+\\${group}\\d+$`)

  let normalized: string
  if (plain.test(trimmed)) normalized = trimmed.replace(decimal, '.')
  else if (grouped.test(trimmed)) normalized = trimmed.replaceAll(group, '').replace(decimal, '.')
  else if (foreign.test(trimmed)) normalized = trimmed.replace(group, '.')
  else return undefined

  const fraction = normalized.split('.')[1] ?? ''
  return { value: Number(normalized), decimals: fraction.replace(/0+$/, '').length }
}

export function formatForInput(value: number, locale: Locale): string {
  return new Intl.NumberFormat(locale, { maximumFractionDigits: 2 }).format(value)
}
