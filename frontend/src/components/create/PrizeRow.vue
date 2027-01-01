<script setup lang="ts">
import UButton from '@nuxt/ui/components/Button.vue'
import { computed, nextTick, useId } from 'vue'
import RecordPips from '@/components/RecordPips.vue'
import type { EventDraftForm } from '@/composables/useEventDraft'
import { fieldId, focusField } from '@/composables/useFieldFocus'
import type { PrizeDraft } from '@/domain/eventDraft'
import { prizeField } from '@/domain/eventDraftValidation'
import type { MagicEvent } from '@/domain/events'
import { useAppI18n } from '@/i18n/useAppI18n'
import EventSelect from './EventSelect.vue'
import MoneyField from './MoneyField.vue'

const props = defineProps<{
  form: EventDraftForm
  wins: number
  maxWins: number
  prizes: readonly PrizeDraft[]
  /** `undefined`, solange sie nicht geladen sind. */
  events: readonly MagicEvent[] | undefined
  isLoadingEvents: boolean
}>()
const emit = defineEmits<{ enter: [] }>()

const { t } = useAppI18n()

const headingId = useId()
const addCashId = useId()
const atWins = computed(() => t('common.atWins', props.wins))

function add(type: PrizeDraft['type']) {
  if (type === 'EVENT_ENTRY' && !props.events) return
  void focusField(props.form.addPrize(props.wins, type))
}

async function remove(id: number) {
  props.form.removePrize(id)
  await nextTick()
  document.getElementById(addCashId)?.focus()
}
</script>

<template>
  <div
    role="group"
    :aria-labelledby="headingId"
    class="flex flex-wrap gap-x-6 gap-y-3 border-t border-default px-[clamp(1rem,2.4vw,1.5rem)] py-5"
  >
    <div class="flex flex-[1_0_128px] flex-col gap-1.5 sm:max-w-[168px] sm:pt-2.5">
      <h3 :id="headingId" class="leading-[1.4] font-semibold">{{ t('common.wins', wins) }}</h3>
      <RecordPips :count="wins" :of="maxWins" kind="win" />
    </div>

    <p v-if="prizes.length === 0" class="flex-[1_1_200px] pt-[11px] text-muted">
      {{ t('common.noPrize') }}
    </p>
    <div v-else class="flex max-w-[480px] min-w-0 flex-[1_1_300px] flex-col gap-2.5">
      <div v-for="(prize, index) in prizes" :key="prize.id" class="flex gap-2">
        <MoneyField
          v-if="prize.type === 'CASH'"
          class="min-w-0 flex-1"
          :amount="prize.amount"
          :currency="prize.currency"
          :input-id="fieldId(prizeField(prize.id))"
          :amount-label="t('create.prizes.amount', { index: index + 1, atWins })"
          :currency-label="t('create.prizes.currency', { index: index + 1, atWins })"
          :error="form.errorOf(prizeField(prize.id))"
          @update:amount="form.updatePrize({ ...prize, amount: $event })"
          @update:currency="form.updatePrize({ ...prize, currency: $event })"
          @leave="form.leave(prizeField(prize.id))"
          @enter="emit('enter')"
        />
        <EventSelect
          v-else
          class="min-w-0 flex-1"
          :model-value="prize.eventId"
          :select-id="fieldId(prizeField(prize.id))"
          :label="t('create.prizes.event', { index: index + 1, atWins })"
          :events="events ?? []"
          :error="form.errorOf(prizeField(prize.id))"
          @update:model-value="form.updatePrize({ ...prize, eventId: $event })"
          @leave="form.leave(prizeField(prize.id))"
        />
        <UButton
          icon="i-lucide-trash-2"
          variant="ghost"
          color="neutral"
          class="size-12 shrink-0 self-start p-0 text-muted"
          :ui="{ leadingIcon: 'size-5' }"
          :aria-label="t('create.prizes.remove', { index: index + 1, atWins })"
          @click="remove(prize.id)"
        />
      </div>
    </div>

    <div class="flex flex-wrap items-start gap-1 self-start pt-0.5 sm:ml-auto sm:gap-2">
      <UButton
        :id="addCashId"
        size="lg"
        variant="ghost"
        class="max-sm:px-2"
        icon="i-lucide-plus"
        :aria-label="t('create.prizes.addCash', { atWins })"
        @click="add('CASH')"
      >
        {{ t('create.prizes.cash') }}
      </UButton>
      <UButton
        v-if="events?.length !== 0"
        size="lg"
        variant="ghost"
        class="max-sm:px-2"
        :icon="isLoadingEvents ? 'i-lucide-loader-circle' : 'i-lucide-plus'"
        :ui="isLoadingEvents ? { leadingIcon: 'animate-spin' } : {}"
        :aria-disabled="!events"
        :aria-label="t('create.prizes.addEntry', { atWins })"
        @click="add('EVENT_ENTRY')"
      >
        {{ t('create.prizes.entry') }}
      </UButton>
    </div>
  </div>
</template>
