<script setup lang="ts">
import UInput from '@nuxt/ui/components/Input.vue'
import type { Currency } from '@/domain/events'
import CurrencySelect from './CurrencySelect.vue'
import DraftField from './DraftField.vue'

/** Betrag und Währung nebeneinander. Hinweis und Fehler gehören zum Betrag, nutzen aber beide Spalten. */
defineProps<{
  inputId: string
  amountLabel: string
  currencyLabel: string
  help?: string
  error: string | undefined
}>()
const amount = defineModel<string>('amount', { required: true })
const currency = defineModel<Currency>('currency', { required: true })
const emit = defineEmits<{ leave: []; enter: [] }>()

const SECOND_ROW = 'col-span-full row-start-2'
</script>

<template>
  <div class="@container grid grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)] gap-x-2">
    <DraftField
      :help="help"
      :error="error"
      class="contents [&>:last-child]:contents"
      :ui="{ wrapper: 'hidden', help: SECOND_ROW, error: SECOND_ROW }"
    >
      <UInput
        :id="inputId"
        v-model="amount"
        :aria-label="amountLabel"
        inputmode="decimal"
        @blur="emit('leave')"
        @keydown.enter.prevent="emit('enter')"
      />
    </DraftField>
    <CurrencySelect v-model="currency" :label="currencyLabel" />
  </div>
</template>
