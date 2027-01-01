import { computed, onMounted, onUnmounted, shallowRef } from 'vue'
import { onBeforeRouteLeave, useRouter } from 'vue-router'

/**
 * Hält das Verlassen der Seite an, solange es ungesicherte Eingaben gibt. Innerhalb der App fragt
 * ein eigener Dialog (`isAsking`, `answer`), beim Schließen des Tabs fragt der Browser.
 */
export function useLeaveGuard(hasUnsavedInput: () => boolean) {
  const router = useRouter()
  /** Wohin es nach „Verwerfen“ geht. */
  const target = shallowRef<string>()
  let isDiscarded = false
  const isBlocking = () => !isDiscarded && hasUnsavedInput()

  async function answer(leave: boolean): Promise<void> {
    const path = target.value
    target.value = undefined
    if (!leave || path === undefined) return
    isDiscarded = true
    await router.push(path)
  }

  onBeforeRouteLeave((to) => {
    if (!isBlocking()) return true
    target.value = to.fullPath
    return false
  })

  const keepTab = (event: BeforeUnloadEvent) => {
    if (isBlocking()) event.preventDefault()
  }
  onMounted(() => {
    window.addEventListener('beforeunload', keepTab)
  })
  onUnmounted(() => {
    window.removeEventListener('beforeunload', keepTab)
  })

  return { isAsking: computed(() => target.value !== undefined), answer }
}
