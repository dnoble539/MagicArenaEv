<script setup lang="ts">
import { useTemplateRef, watch } from 'vue'
import { fetchEvents } from '@/api/eventApi'
import BackLink from '@/components/BackLink.vue'
import ActionBar from '@/components/create/ActionBar.vue'
import BasicsCard from '@/components/create/BasicsCard.vue'
import DiscardDialog from '@/components/create/DiscardDialog.vue'
import PrizesCard from '@/components/create/PrizesCard.vue'
import SaveFailure from '@/components/create/SaveFailure.vue'
import PageHeading from '@/components/PageHeading.vue'
import RetryNote from '@/components/RetryNote.vue'
import StatusNote from '@/components/StatusNote.vue'
import { useAnnouncer } from '@/composables/useAnnouncer'
import { useDraftNotes } from '@/composables/useDraftNotes'
import { useEventDraft } from '@/composables/useEventDraft'
import { useErrorFocus } from '@/composables/useFieldFocus'
import { useLeaveGuard } from '@/composables/useLeaveGuard'
import { useRequest } from '@/composables/useRequest'
import { useRetry } from '@/composables/useRetry'
import { useSaveEvent } from '@/composables/useSaveEvent'
import { useAppI18n } from '@/i18n/useAppI18n'

const { t } = useAppI18n()
const { announce } = useAnnouncer()

const { data: events, status: eventsStatus, run: loadEvents } = useRequest(fetchEvents)
const { hasFailed: haveEventsFailed, isRetrying, retry } = useRetry(eventsStatus, loadEvents)
watch(
  eventsStatus,
  (status) => {
    if (status === 'error') announce(t('create.eventsFailed.title'))
    else if (!isRetrying.value) return
    else if (status === 'loading') announce(t('overview.loading'))
    else announce(t('overview.loaded', events.value?.length ?? 0))
  },
  // Sofort, denn danach gilt der neue Versuch schon als beendet.
  { flush: 'sync' },
)
void loadEvents()

const form = useEventDraft()
const notes = useDraftNotes(form.draft, events)
const fields = useTemplateRef<HTMLElement>('fields')
const { rememberFocus, focusFirstError, focusNextError } = useErrorFocus(fields)
const { save, isSaving, isSaved, errorCount, failure } = useSaveEvent(form, focusFirstError)
const { isAsking, answer } = useLeaveGuard(() => form.isChanged.value && !isSaved.value)
</script>

<template>
  <BackLink />
  <PageHeading :text="t('create.title')" />
  <!-- Ohne Absenden-Button: Enter speichert nie, denn Speichern ist endgültig. -->
  <form novalidate class="flex flex-col gap-6" @submit.prevent>
    <div ref="fields" class="contents" @focusin="rememberFocus">
      <BasicsCard :form="form" />
      <PrizesCard :form="form" :events="events" :is-loading-events="eventsStatus === 'loading'">
        <RetryNote
          v-if="haveEventsFailed"
          class="mt-3"
          :title="t('create.eventsFailed.title')"
          :text="t('create.eventsFailed.text')"
          :loading="isRetrying"
          @retry="retry"
        />
      </PrizesCard>
    </div>
    <StatusNote v-for="note in notes" :key="note.title" tone="warning" :title="note.title">
      {{ note.text }}
    </StatusNote>
    <ActionBar
      :error-count="errorCount"
      :is-saving="isSaving"
      :warnings="notes.map(({ summary }) => summary)"
      @save="save"
      @next-error="focusNextError"
    >
      <SaveFailure v-if="failure" v-bind="failure" />
    </ActionBar>
  </form>
  <DiscardDialog :open="isAsking" :is-saving="isSaving" @answer="answer" />
</template>
