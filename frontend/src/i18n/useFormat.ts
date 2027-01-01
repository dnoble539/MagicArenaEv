import { computed } from 'vue'
import { useAppI18n } from './useAppI18n'

const SMALLEST_SHOWN_PROBABILITY = 0.001

/** Zahlen und Aufzählungen in der Schreibweise der eingestellten Sprache. */
export function useFormat() {
  const { locale } = useAppI18n()

  const number = (options: Intl.NumberFormatOptions) =>
    computed(() => new Intl.NumberFormat(locale.value, options))

  const whole = number({ maximumFractionDigits: 0 })
  const fraction = number({ minimumFractionDigits: 2, maximumFractionDigits: 2 })
  const probabilityFormat = number({
    style: 'percent',
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  })
  const winRateFormat = number({ style: 'percent', maximumFractionDigits: 1 })
  const listFormat = computed(() => new Intl.ListFormat(locale.value))

  const amount = (value: number) => (Number.isInteger(value) ? whole : fraction).value.format(value)

  const signedAmount = (value: number) => {
    const sign = value > 0 ? '+' : value < 0 ? '−' : ''
    return sign + amount(Math.abs(value))
  }

  /** Das Backend rundet: Unmöglich ist eine Siegzahl nur bei einer Winrate von 0 oder 100 %. */
  const probability = (value: number, winProbability: number) => {
    const isPossible = winProbability > 0 && winProbability < 1
    return isPossible && value < SMALLEST_SHOWN_PROBABILITY
      ? `< ${probabilityFormat.value.format(SMALLEST_SHOWN_PROBABILITY)}`
      : probabilityFormat.value.format(value)
  }

  const winRate = (value: number) => winRateFormat.value.format(value)

  const list = (names: readonly string[]) => listFormat.value.format(names)

  return { amount, signedAmount, probability, winRate, list }
}
