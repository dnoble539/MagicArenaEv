<script setup lang="ts">
import type { Money } from '@/domain/events'
import { useFormat } from '@/i18n/useFormat'
import CurrencyIcon from './CurrencyIcon.vue'

defineProps<{ money: Money; signed?: boolean }>()

const { amount, signedAmount } = useFormat()
</script>

<template>
  <span class="inline-flex items-center gap-1.5 whitespace-nowrap">
    {{ signed ? signedAmount(money.amount) : amount(money.amount) }}
    <CurrencyIcon :currency="money.currency" />
  </span>
</template>
