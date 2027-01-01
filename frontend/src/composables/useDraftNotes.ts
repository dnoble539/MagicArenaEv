import { computed, watch } from 'vue'
import type { Ref } from 'vue'
import { draftPrizes, hiddenWins } from '@/domain/eventDraft'
import type { EventDraft } from '@/domain/eventDraft'
import { foreignCurrencies } from '@/domain/events'
import type { MagicEvent } from '@/domain/events'
import { useAppI18n } from '@/i18n/useAppI18n'
import { useFormat } from '@/i18n/useFormat'
import { useAnnouncer } from './useAnnouncer'

// Beim Tippen von „12“ steht kurz „1“ im Feld.
const ANNOUNCE_DELAY = 500

/** Hinweise zum Entwurf, die das Speichern nicht verhindern. Neue werden angesagt. */
export function useDraftNotes(
  draft: Readonly<Ref<EventDraft>>,
  events: Readonly<Ref<readonly MagicEvent[] | undefined>>,
) {
  const { t } = useAppI18n()
  const { list } = useFormat()
  const { announce } = useAnnouncer()

  const hiddenNote = computed(() => {
    const wins = hiddenWins(draft.value)
    if (wins.length === 0) return []
    return [
      {
        summary: t('create.hidden.summary'),
        title: t('create.hidden.title', { wins: list(wins.map(String)) }),
        text: t('create.hidden.text'),
      },
    ]
  })

  const foreignNote = computed(() => {
    const { currency } = draft.value.entryFee
    const eventById = (id: number) => events.value?.find((event) => event.id === id)
    const others = foreignCurrencies(currency, draftPrizes(draft.value), eventById)
    if (others.length === 0) return []
    const names = {
      fee: t(`common.currency.${currency}`),
      others: list(others.map((other) => t(`common.currency.${other}`))),
    }
    return [
      {
        summary: t('create.foreign.summary'),
        title: t('create.foreign.title'),
        text: t('create.foreign.text', names, others.length),
      },
    ]
  })

  const notes = computed(() => [...hiddenNote.value, ...foreignNote.value])

  // Als ein Text, damit der Vergleich nicht bei jeder Eingabe anschlägt.
  const spoken = computed(() =>
    notes.value.map(({ title, text }) => `${title}. ${text}`).join('\n'),
  )
  watch(spoken, (current, previous, onCleanup) => {
    const known = previous.split('\n')
    const added = current.split('\n').filter((note) => !known.includes(note))
    if (added.length === 0) return
    const timer = setTimeout(() => {
      announce(added.join(' '))
    }, ANNOUNCE_DELAY)
    onCleanup(() => {
      clearTimeout(timer)
    })
  })

  return notes
}
