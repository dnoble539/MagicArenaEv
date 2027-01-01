import type { Ref } from 'vue'
import { ref, watch } from 'vue'
import { formatForInput } from '@/domain/numberInput'
import { parseWinRate } from '@/domain/winRate'
import { useAppI18n } from '@/i18n/useAppI18n'

/** Textfeld für eine Winrate in Prozent. Erst `commit` übernimmt den Text. */
export function useWinRateInput(winRate: Ref<number>) {
  const { locale } = useAppI18n()
  const text = ref(formatForInput(winRate.value, locale.value))
  /** Der zuletzt abgelehnte Text, sonst `undefined`. */
  const invalidText = ref<string>()

  function commit() {
    const parsed = parseWinRate(text.value, locale.value)
    if (parsed === undefined) {
      invalidText.value = text.value
      return
    }
    invalidText.value = undefined
    text.value = formatForInput(parsed, locale.value)
    winRate.value = parsed
  }

  watch(locale, (next, previous) => {
    const parsed = parseWinRate(text.value, previous)
    if (parsed !== undefined) text.value = formatForInput(parsed, next)
  })

  return { text, invalidText, commit }
}
