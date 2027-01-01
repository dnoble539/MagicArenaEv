<script setup lang="ts">
import USelect from '@nuxt/ui/components/Select.vue'
import { computed, ref } from 'vue'
import CurrencyIcon from '@/components/CurrencyIcon.vue'
import { sortByName } from '@/domain/events'
import type { MagicEvent } from '@/domain/events'
import { useAppI18n } from '@/i18n/useAppI18n'
import DraftField from './DraftField.vue'

const props = defineProps<{
  selectId: string
  label: string
  events: readonly MagicEvent[]
  error: string | undefined
}>()
const eventId = defineModel<number | undefined>({ required: true })
const emit = defineEmits<{ leave: [] }>()

const { t, locale } = useAppI18n()

const items = computed(() =>
  sortByName(props.events, locale.value).map(({ id, name, entryFee }) => ({
    value: id,
    label: name,
    currency: entryFee.currency,
  })),
)
const chosen = computed(() => items.value.find(({ value }) => value === eventId.value))

/** Beim Öffnen wandert der Fokus in die Liste, das ist noch kein Verlassen. */
const isOpen = ref(false)
function leave() {
  if (!isOpen.value) emit('leave')
}
</script>

<template>
  <DraftField :error="error">
    <USelect
      :id="selectId"
      v-model="eventId"
      v-model:open="isOpen"
      :items="items"
      :aria-label="label"
      class="w-full"
      :ui="{ itemLabel: 'whitespace-normal wrap-anywhere' }"
      @focusout="leave"
    >
      <span v-if="chosen" class="flex items-center gap-2">
        <span class="truncate">{{ chosen.label }}</span>
        <CurrencyIcon :currency="chosen.currency" class="shrink-0" />
      </span>
      <template v-else>{{ t('create.prizes.chooseEvent') }}</template>
      <template #item-label="{ item }">
        {{ item.label }}
        <CurrencyIcon :currency="item.currency" class="ms-1 align-[-0.125em]" />
      </template>
    </USelect>
  </DraftField>
</template>
