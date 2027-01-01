<script setup lang="ts">
import UIcon from '@nuxt/ui/components/Icon.vue'
import { RouterLink } from 'vue-router'
import MoneyAmount from '@/components/MoneyAmount.vue'
import PlaceholderBar from '@/components/PlaceholderBar.vue'
import type { Prize } from '@/domain/events'
import { useAppI18n } from '@/i18n/useAppI18n'

defineProps<{
  prizes: readonly Prize[]
  eventName: (eventId: number) => string | undefined
}>()

const { t } = useAppI18n()
</script>

<template>
  <span v-if="prizes.length === 0" class="text-muted">{{ t('common.noPrize') }}</span>
  <ul v-else class="flex flex-wrap gap-x-5 gap-y-1.5">
    <li v-for="(prize, index) in prizes" :key="index">
      <MoneyAmount v-if="prize.type === 'CASH'" :money="prize" />
      <span v-else class="flex items-start gap-1.5">
        <UIcon name="i-lucide-ticket" class="mt-[3px] size-4.5 shrink-0 text-muted" />
        <RouterLink
          v-if="eventName(prize.eventId)"
          :to="{ name: 'detail', params: { id: prize.eventId } }"
          class="text-link inline-block wrap-anywhere"
        >
          {{ eventName(prize.eventId) }}
        </RouterLink>
        <PlaceholderBar v-else class="my-0.5 h-5 w-40" />
      </span>
    </li>
  </ul>
</template>
