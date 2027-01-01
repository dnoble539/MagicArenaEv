<script setup lang="ts">
import { RouterLink } from 'vue-router'
import MoneyAmount from '@/components/MoneyAmount.vue'
import PlaceholderBar from '@/components/PlaceholderBar.vue'
import RecordCount from '@/components/RecordCount.vue'
import type { MagicEvent } from '@/domain/events'
import { useAppI18n } from '@/i18n/useAppI18n'

/** Ohne `events` zeigt die Tabelle Platzhalter in denselben Maßen. */
defineProps<{ events?: readonly MagicEvent[] | undefined }>()

const { t } = useAppI18n()

const BODY_CELL = 'border-t border-default cell-padding py-4'
const WIDE_ONLY = '@max-[560px]:hidden'
const PLACEHOLDER_WIDTHS = ['60%', '80%', '44%', '50%', '90%']
</script>

<template>
  <div class="card @container">
    <div class="relative overflow-x-auto rounded-2xl">
      <table class="w-full border-separate border-spacing-0" :aria-hidden="!events">
        <thead>
          <tr>
            <th scope="col" class="head-cell w-[46%] text-left">
              {{ t('overview.columns.name') }}
            </th>
            <th scope="col" class="head-cell w-[17%] text-left">
              {{ t('common.maxWins') }}
            </th>
            <th scope="col" class="head-cell w-[17%] text-left">
              {{ t('overview.columns.maxLosses') }}
            </th>
            <th scope="col" class="head-cell w-[20%] text-right">
              {{ t('overview.columns.entryFee') }}
            </th>
          </tr>
        </thead>
        <tbody v-if="events">
          <tr v-for="event in events" :key="event.id" class="relative hover:bg-elevated">
            <th scope="row" :class="BODY_CELL" class="text-left font-semibold wrap-anywhere">
              <!-- `after` dehnt den Link auf die ganze Zeile aus. -->
              <RouterLink
                :to="{ name: 'detail', params: { id: event.id } }"
                class="text-link inline-block min-w-24 py-1 after:absolute after:inset-0"
              >
                {{ event.name }}
              </RouterLink>
            </th>
            <td :class="BODY_CELL">
              <RecordCount :count="event.maxWins" kind="win" :pips-class="WIDE_ONLY" />
            </td>
            <td :class="BODY_CELL">
              <RecordCount :count="event.maxLosses" kind="loss" :pips-class="WIDE_ONLY" />
            </td>
            <td :class="BODY_CELL" class="text-right tabular-nums">
              <MoneyAmount :money="event.entryFee" />
            </td>
          </tr>
        </tbody>
        <tbody v-else>
          <tr v-for="width in PLACEHOLDER_WIDTHS" :key="width">
            <td :class="BODY_CELL"><PlaceholderBar class="my-1 h-6" :style="{ width }" /></td>
            <td :class="BODY_CELL"><PlaceholderBar class="h-5 w-[70%]" /></td>
            <td :class="BODY_CELL"><PlaceholderBar class="h-5 w-[40%]" /></td>
            <td :class="BODY_CELL"><PlaceholderBar class="ml-auto h-5 w-[60%]" /></td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>
