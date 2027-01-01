import type { Ref } from 'vue'
import { computed, nextTick, readonly, ref } from 'vue'
import { focusHeading } from './useFieldFocus'
import type { RequestStatus } from './useRequest'

/**
 * „Erneut versuchen“: Die Fehlermeldung bleibt stehen, bis der neue Versuch entschieden ist. Geht
 * der Fokus mit ihr verloren, bekommt ihn die Überschrift.
 */
export function useRetry(status: Readonly<Ref<RequestStatus>>, run: () => Promise<void>) {
  const isRetrying = ref(false)
  const hasFailed = computed(() => status.value === 'error' || isRetrying.value)

  async function retry(): Promise<void> {
    isRetrying.value = true
    await run()
    isRetrying.value = false
    await nextTick()
    if (document.activeElement === document.body) focusHeading()
  }

  return { hasFailed, isRetrying: readonly(isRetrying), retry }
}
