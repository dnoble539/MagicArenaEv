import { computed, ref, shallowRef } from 'vue'
import { useRouter } from 'vue-router'
import type { ApiError } from '@/api/apiError'
import { createEvent } from '@/api/eventApi'
import type { NewEvent } from '@/domain/events'
import { useAppI18n } from '@/i18n/useAppI18n'
import { useAnnouncer } from './useAnnouncer'
import type { EventDraftForm } from './useEventDraft'
import { focusField } from './useFieldFocus'
import { useRequest } from './useRequest'

/** Prüft den Entwurf, sendet ihn und öffnet danach die Seite des neuen Events. */
export function useSaveEvent(form: EventDraftForm, focusFirstError: () => Promise<void>) {
  const { t } = useAppI18n()
  const { announce } = useAnnouncer()
  const router = useRouter()
  const { data, status, error, run } = useRequest((signal, event: NewEvent) =>
    createEvent(event, signal),
  )
  const wasInvalid = ref(false)
  const rejection = shallowRef<ApiError>()

  const reasonOf = ({ kind }: ApiError) => {
    if (kind === 'unavailable') return t('common.serverUnavailable')
    return kind === 'conflict' ? t('create.error.nameTaken') : t('create.failed.rejected')
  }

  async function save(): Promise<void> {
    if (status.value === 'loading') return
    rejection.value = undefined
    if (!form.validate()) {
      wasInvalid.value = true
      announce(t('create.actions.errorCount', form.errorCount.value))
      await focusFirstError()
      return
    }
    const event = form.toNewEvent()
    announce(t('create.actions.saving'))
    await run(event)
    if (data.value) {
      const { id } = data.value
      await router.push({ name: 'detail', params: { id }, state: { created: true } })
    } else if (error.value?.kind === 'conflict' && form.rejectName(event.name)) {
      await focusField('name')
    } else if (error.value) {
      rejection.value = error.value
      announce(`${t('create.failed.title')}. ${reasonOf(error.value)}`)
    }
  }

  return {
    save,
    isSaving: computed(() => status.value === 'loading'),
    isSaved: computed(() => status.value === 'success'),
    /** Anzahl der sichtbaren Fehler, sobald ein Versuch zu speichern daran gescheitert ist. */
    errorCount: computed(() => (wasInvalid.value ? form.errorCount.value : 0)),
    /** Warum der Server nicht gespeichert hat, falls das nicht schon am Feld steht. */
    failure: computed(
      () =>
        rejection.value && {
          reason: reasonOf(rejection.value),
          details: rejection.value.details,
        },
    ),
  }
}
