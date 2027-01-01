import type { Locale } from './locale'
import { parseDecimal } from './numberInput'

/** Winrate in Prozent, höchstens eine Nachkommastelle. */
export function parseWinRate(text: string, locale: Locale): number | undefined {
  const parsed = parseDecimal(text, locale)
  if (!parsed || parsed.value > 100 || parsed.decimals > 1) return undefined
  return parsed.value
}

// Gerundet, weil z. B. 0.7 / 100 sonst 0.006999999999999999 ergibt.
export function toProbability(percent: number): number {
  return Math.round(percent * 10) / 1000
}
