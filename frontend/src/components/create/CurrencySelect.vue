<script setup lang="ts">
import USelect from '@nuxt/ui/components/Select.vue'
import { computed } from 'vue'
import CurrencyIcon from '@/components/CurrencyIcon.vue'
import { CURRENCIES } from '@/domain/events'
import type { Currency } from '@/domain/events'
import { useAppI18n } from '@/i18n/useAppI18n'

defineProps<{ label: string }>()
const currency = defineModel<Currency>({ required: true })

const { t } = useAppI18n()

const items = computed(() =>
  CURRENCIES.map((value) => ({ value, label: t(`common.currency.${value}`) })),
)
</script>

<template>
  <USelect
    v-model="currency"
    :items="items"
    :aria-label="label"
    class="w-full"
    :ui="{ base: 'ps-10 pe-9' }"
  >
    <!-- Das Symbol bringt seinen Namen für Screenreader mit, der steht hier schon daneben. -->
    <template #leading>
      <span aria-hidden="true" class="flex w-[18px] justify-center">
        <CurrencyIcon :currency="currency" />
      </span>
    </template>
    <!-- Ohne Platz nur das Symbol statt eines abgeschnittenen Namens. -->
    <span class="truncate @max-[230px]:sr-only">{{ t(`common.currency.${currency}`) }}</span>
    <template #item-leading="{ item }">
      <span aria-hidden="true" class="flex w-[18px] justify-center">
        <CurrencyIcon :currency="item.value" />
      </span>
    </template>
  </USelect>
</template>
