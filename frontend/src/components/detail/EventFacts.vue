<script setup lang="ts">
import MoneyAmount from '@/components/MoneyAmount.vue'
import PlaceholderBar from '@/components/PlaceholderBar.vue'
import RecordCount from '@/components/RecordCount.vue'
import type { MagicEvent } from '@/domain/events'
import { useAppI18n } from '@/i18n/useAppI18n'

/** Eckdaten neben der Überschrift, ohne `event` als Platzhalter. */
defineProps<{ event: MagicEvent | undefined }>()

const { t } = useAppI18n()
</script>

<template>
  <dl class="flex flex-wrap gap-x-8 gap-y-4 text-lg font-semibold">
    <div>
      <dt class="text-sm font-normal text-muted">{{ t('common.maxWins') }}</dt>
      <dd class="mt-0.5">
        <RecordCount v-if="event" :count="event.maxWins" kind="win" />
        <PlaceholderBar v-else class="my-1 h-5 w-24" />
      </dd>
    </div>
    <div>
      <dt class="text-sm font-normal text-muted">{{ t('common.maxLosses') }}</dt>
      <dd class="mt-0.5">
        <RecordCount v-if="event" :count="event.maxLosses" kind="loss" />
        <PlaceholderBar v-else class="my-1 h-5 w-12" />
      </dd>
    </div>
    <div>
      <dt class="text-sm font-normal text-muted">{{ t('common.entryFee') }}</dt>
      <dd class="mt-0.5">
        <MoneyAmount v-if="event" :money="event.entryFee" />
        <PlaceholderBar v-else class="my-1 h-5 w-20" />
      </dd>
    </div>
  </dl>
</template>
