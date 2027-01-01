import { nextTick } from 'vue'
import type { Ref } from 'vue'
import type { DraftField } from '@/domain/eventDraftValidation'

/** `id` des Bedienelements zu einem Feld des Entwurfs. */
export const fieldId = (field: DraftField) => `field-${field}`

export async function focusField(field: DraftField): Promise<void> {
  await nextTick()
  document.getElementById(fieldId(field))?.focus()
}

export function focusHeading(): void {
  document.querySelector<HTMLElement>('h1')?.focus({ preventScroll: true })
}

/** Führt durch die fehlerhaften Felder in `container`, in der Reihenfolge der Seite. */
export function useErrorFocus(container: Readonly<Ref<HTMLElement | null>>) {
  let lastFocused: Node | undefined

  const invalidFields = () => [
    ...(container.value?.querySelectorAll<HTMLElement>('[aria-invalid="true"]') ?? []),
  ]
  const isAfterLastFocused = (field: Node) =>
    lastFocused !== undefined &&
    (lastFocused.compareDocumentPosition(field) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0

  return {
    rememberFocus: (event: FocusEvent) => {
      if (event.target instanceof Node) lastFocused = event.target
    },
    focusFirstError: async () => {
      await nextTick()
      invalidFields()[0]?.focus()
    },
    focusNextError: () => {
      const fields = invalidFields()
      ;(fields.find(isAfterLastFocused) ?? fields[0])?.focus()
    },
  }
}
