import { computed, shallowRef, watch } from 'vue'
import { convertAmounts, initialDraft, toNewEvent, withMaxWins } from '@/domain/eventDraft'
import type { EventDraft, PrizeDraft } from '@/domain/eventDraft'
import { prizeField, validateDraft } from '@/domain/eventDraftValidation'
import type { DraftField, DraftProblem } from '@/domain/eventDraftValidation'
import type { Currency } from '@/domain/events'
import { useAppI18n } from '@/i18n/useAppI18n'
import { useFormat } from '@/i18n/useFormat'
import { useAfterClick } from './useAfterClick'
import { useAnnouncer } from './useAnnouncer'

interface Problem extends Omit<DraftProblem, 'key'> {
  field: DraftField
  key: DraftProblem['key'] | 'nameTaken'
}

export type EventDraftForm = ReturnType<typeof useEventDraft>

/** Zustand des Formulars „Event anlegen“: Eingaben, und welche Fehler gerade sichtbar sind. */
export function useEventDraft() {
  const { t, locale } = useAppI18n()
  const { amount } = useFormat()
  const afterClick = useAfterClick()
  const { announce } = useAnnouncer()

  const draft = shallowRef<EventDraft>(initialDraft())
  const takenName = shallowRef<string>()
  let lastId = 0
  let lastCurrency = draft.value.entryFee.currency

  const isChanged = computed(() => JSON.stringify(draft.value) !== JSON.stringify(initialDraft()))

  const problems = computed((): Problem[] => {
    const found: Problem[] = validateDraft(draft.value, locale.value)
    const isTaken = draft.value.name.trim() === takenName.value
    return isTaken ? [...found, { field: 'name', key: 'nameTaken' }] : found
  })

  /**
   * Felder, an denen ein Fehler steht. Beim Tippen kommen keine hinzu, behobene fallen weg. Was nur
   * ausgeblendet ist, bleibt vorgemerkt.
   */
  const revealed = shallowRef<ReadonlySet<DraftField>>(new Set())
  watch(problems, (current) => {
    const hidden = draft.value.prizes.slice(draft.value.shownMaxWins + 1).flat()
    const fields = [...current.map(({ field }) => field), ...hidden.map(({ id }) => prizeField(id))]
    revealed.value = new Set(fields.filter((field) => revealed.value.has(field)))
  })
  const reveal = (some: readonly Problem[]) => {
    revealed.value = new Set([...revealed.value, ...some.map(({ field }) => field)])
  }
  /** Ein doppelter Preis steht am zweiten der beiden, auch wenn der erste geändert wurde. */
  const duplicates = () => problems.value.filter(({ key }) => key === 'duplicatePrize')

  const errors = computed(
    () =>
      new Map(
        problems.value
          .filter(({ field }) => revealed.value.has(field))
          .map(({ field, key, params = {} }) => {
            const numbers = Object.entries(params).map(([name, value]) => [name, amount(value)])
            return [field, t(`create.error.${key}`, Object.fromEntries(numbers))]
          }),
      ),
  )

  watch(
    locale,
    (to, from) => {
      draft.value = convertAmounts(draft.value, from, to)
    },
    { flush: 'sync' },
  )

  /** Eine Auswahl ist anders als Tippen sofort fertig, ein Duplikat also gleich zu sehen. */
  function chooseCurrency(before: Currency, after: Currency) {
    if (after === before) return
    lastCurrency = after
    reveal(duplicates())
  }

  function update(changes: Partial<Pick<EventDraft, 'name' | 'maxLosses' | 'entryFee'>>) {
    const before = draft.value.entryFee.currency
    draft.value = { ...draft.value, ...changes }
    chooseCurrency(before, draft.value.entryFee.currency)
  }

  function setMaxWins(text: string) {
    draft.value = withMaxWins(draft.value, text)
  }

  const changeRows = (change: (row: PrizeDraft[], wins: number) => PrizeDraft[]) => {
    draft.value = { ...draft.value, prizes: draft.value.prizes.map(change) }
  }

  function addPrize(wins: number, type: PrizeDraft['type']): DraftField {
    const id = ++lastId
    const prize: PrizeDraft =
      type === 'CASH'
        ? { id, type, amount: '', currency: lastCurrency }
        : { id, type, eventId: undefined }
    changeRows((row, index) => (index === wins ? [...row, prize] : row))
    return prizeField(id)
  }

  function updatePrize(changed: PrizeDraft) {
    const before = draft.value.prizes.flat().find(({ id }) => id === changed.id)
    changeRows((row) => row.map((prize) => (prize === before ? changed : prize)))
    if (before?.type === 'CASH' && changed.type === 'CASH') {
      chooseCurrency(before.currency, changed.currency)
    } else {
      reveal(duplicates())
    }
  }

  function removePrize(id: number) {
    changeRows((row) => row.filter((prize) => prize.id !== id))
  }

  /** Beim Verlassen eines Felds: Beträge formatieren, den Fehler des Felds zeigen und ansagen. */
  function leave(field: DraftField) {
    draft.value = convertAmounts(draft.value, locale.value, locale.value)
    afterClick(() => {
      const before = revealed.value
      reveal([...problems.value.filter((problem) => problem.field === field), ...duplicates()])
      const added = [...errors.value].filter(([shown]) => !before.has(shown))
      if (added.length > 0) announce(added.map(([, text]) => text).join(' '))
    })
  }

  /** Zeigt alle Fehler. Liefert `true`, wenn es keine gibt. */
  function validate(): boolean {
    reveal(problems.value)
    return problems.value.length === 0
  }

  return {
    draft: computed(() => draft.value),
    isChanged,
    errorCount: computed(() => errors.value.size),
    errorOf: (field: DraftField) => errors.value.get(field),
    update,
    setMaxWins,
    addPrize,
    updatePrize,
    removePrize,
    leave,
    validate,
    /** Liefert `false`, wenn inzwischen ein anderer Name im Feld steht. */
    rejectName: (name: string): boolean => {
      takenName.value = name
      const taken = problems.value.filter(({ key }) => key === 'nameTaken')
      reveal(taken)
      return taken.length > 0
    },
    toNewEvent: () => toNewEvent(draft.value, locale.value),
  }
}
