import { computed, ref, watch } from 'vue'
import { evaluateEvent, fetchEvent, fetchEvents } from '@/api/eventApi'
import { toProbability } from '@/domain/winRate'
import { useRequest } from './useRequest'
import { useRetry } from './useRetry'

const INITIAL_WIN_RATE = 50

export type DetailPhase =
  | 'loading'
  | 'missing'
  | 'loadFailed'
  | 'calculating'
  | 'recalculating'
  | 'calculationFailed'
  | 'notConvertible'
  | 'ready'

/** Event, Bewertung und Namen der Preis-Events, jeweils mit eigenem Zustand. */
export function useEventDetail(eventId: number) {
  /** In Prozent. Eine Änderung löst eine neue Bewertung aus. */
  const winRate = ref(INITIAL_WIN_RATE)

  const event = useRequest((signal) => fetchEvent(eventId, signal))
  const evaluation = useRequest((signal) =>
    evaluateEvent(eventId, toProbability(winRate.value), signal),
  )
  const allEvents = useRequest(fetchEvents)

  async function loadEvent() {
    await event.run()
    if (event.data.value?.prizes.some((prize) => prize.type === 'EVENT_ENTRY')) {
      void allEvents.run()
    }
  }

  const eventRetry = useRetry(event.status, async () => {
    if (evaluation.status.value === 'error') void evaluation.run()
    await loadEvent()
  })
  const evaluationRetry = useRetry(evaluation.status, evaluation.run)

  const phase = computed((): DetailPhase => {
    const failure = event.error.value?.kind
    // 400 kommt bei einer Nummer, die das Backend nicht lesen kann, z. B. mit 30 Stellen.
    if (failure) return failure === 'notFound' || failure === 'invalid' ? 'missing' : 'loadFailed'
    if (!event.data.value) return 'loading'
    if (evaluation.error.value) {
      return evaluation.error.value.kind === 'notConvertible'
        ? 'notConvertible'
        : 'calculationFailed'
    }
    if (evaluation.status.value === 'success') return 'ready'
    return evaluation.data.value ? 'recalculating' : 'calculating'
  })

  /** Das gezeigte Ergebnis gehört noch zur vorigen Winrate. */
  const isStale = computed(
    () => evaluation.status.value === 'loading' && evaluation.data.value !== undefined,
  )

  const prizeEvent = (id: number) => allEvents.data.value?.find((other) => other.id === id)
  const areNamesLoading = computed(() => ['idle', 'loading'].includes(allEvents.status.value))

  watch(winRate, () => void evaluation.run())
  void loadEvent()
  void evaluation.run()

  return {
    winRate,
    event: event.data,
    evaluation: evaluation.data,
    phase,
    isStale,
    prizeEvent,
    areNamesLoading,
    eventRetry,
    evaluationRetry,
  }
}
