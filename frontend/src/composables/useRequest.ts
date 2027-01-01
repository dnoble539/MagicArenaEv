import { onScopeDispose, readonly, ref, shallowRef } from 'vue'
import { ApiError } from '@/api/apiError'

export type RequestStatus = 'idle' | 'loading' | 'success' | 'error'

/**
 * Zustand eines Requests. Ein neuer Aufruf bricht den laufenden ab, das letzte erfolgreiche
 * Ergebnis bleibt beim Laden und im Fehlerfall erhalten.
 */
export function useRequest<T, A extends unknown[]>(
  load: (signal: AbortSignal, ...args: A) => Promise<T>,
) {
  const status = ref<RequestStatus>('idle')
  const data = shallowRef<T>()
  const error = shallowRef<ApiError>()
  let controller: AbortController | undefined

  async function run(...args: A): Promise<void> {
    controller?.abort()
    const current = new AbortController()
    controller = current
    status.value = 'loading'
    error.value = undefined
    try {
      const result = await load(current.signal, ...args)
      if (current.signal.aborted) return
      data.value = result
      status.value = 'success'
    } catch (reason) {
      if (current.signal.aborted) return
      error.value =
        reason instanceof ApiError ? reason : new ApiError('unavailable', [], { cause: reason })
      status.value = 'error'
    }
  }

  onScopeDispose(() => controller?.abort(), true)

  return { status: readonly(status), data, error, run }
}
