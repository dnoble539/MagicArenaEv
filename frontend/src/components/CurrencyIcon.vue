<script setup lang="ts">
import type { Currency } from '@/domain/events'
import { useAppI18n } from '@/i18n/useAppI18n'

defineProps<{ currency: Currency }>()

const { t } = useAppI18n()

const SIGNS: Partial<Record<Currency, string>> = { EURO: '€', DOLLAR: '$' }
</script>

<template>
  <span v-if="SIGNS[currency]">{{ SIGNS[currency] }}</span>
  <span v-else class="inline-flex">
    <svg
      viewBox="0 0 24 24"
      class="size-[1em] shrink-0 group-data-highlighted:text-inverted"
      :class="currency === 'GEMS' ? 'text-gem' : 'text-coin'"
      aria-hidden="true"
    >
      <template v-if="currency === 'GEMS'">
        <path d="M7 3h10l5 6-10 12L2 9z" fill="currentColor" />
        <path
          d="M7 3l5 6 5-6M2 9h20M12 9v12"
          fill="none"
          class="stroke-white group-data-highlighted:stroke-primary"
          stroke-width="1.4"
          stroke-linejoin="round"
        />
      </template>
      <template v-else>
        <circle cx="12" cy="12" r="10" fill="currentColor" />
        <circle
          cx="12"
          cy="12"
          r="6.5"
          fill="none"
          class="stroke-white group-data-highlighted:stroke-primary"
          stroke-width="1.6"
        />
      </template>
    </svg>
    <span class="sr-only">{{ t(`common.currency.${currency}`) }}</span>
  </span>
</template>
