<script setup lang="ts">
import { computed } from 'vue'
import type { EventDraftForm } from '@/composables/useEventDraft'
import { focusField } from '@/composables/useFieldFocus'
import { visiblePrizes } from '@/domain/eventDraft'
import { prizeField } from '@/domain/eventDraftValidation'
import type { MagicEvent } from '@/domain/events'
import { useAppI18n } from '@/i18n/useAppI18n'
import PrizeRow from './PrizeRow.vue'

const props = defineProps<{
  form: EventDraftForm
  events: readonly MagicEvent[] | undefined
  isLoadingEvents: boolean
}>()

const { t } = useAppI18n()

const rows = computed(() => visiblePrizes(props.form.draft.value))

/** Enter im Betrag: weiter zum ersten Betrag der nächsten Siegzahl. */
function goTo(wins: number) {
  const row = rows.value[wins]
  if (!row) return
  const cash = row.find(({ type }) => type === 'CASH')
  void focusField(cash ? prizeField(cash.id) : props.form.addPrize(wins, 'CASH'))
}
</script>

<template>
  <section class="card">
    <div class="flex flex-col gap-1 p-[clamp(1rem,2.4vw,1.5rem)]">
      <h2 class="section-heading">{{ t('create.prizes.title') }}</h2>
      <p class="text-muted">{{ t('create.prizes.hint') }}</p>
      <p v-if="events?.length === 0" class="mt-2">{{ t('create.prizes.noEvents') }}</p>
      <slot />
    </div>
    <PrizeRow
      v-for="(prizes, wins) in rows"
      :key="wins"
      :form="form"
      :wins="wins"
      :max-wins="rows.length - 1"
      :prizes="prizes"
      :events="events"
      :is-loading-events="isLoadingEvents"
      @enter="goTo(wins + 1)"
    />
  </section>
</template>
