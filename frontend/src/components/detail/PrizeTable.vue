<script setup lang="ts">
import { computed } from 'vue'
import PlaceholderBar from '@/components/PlaceholderBar.vue'
import type { EventEvaluation, MagicEvent } from '@/domain/events'
import { prizesByWins, sortPrizes } from '@/domain/events'
import { useAppI18n } from '@/i18n/useAppI18n'
import { useFormat } from '@/i18n/useFormat'
import PrizeList from './PrizeList.vue'

const props = defineProps<{
  /** Fehlt das Event oder die Bewertung noch, stehen dort Platzhalter. */
  event?: MagicEvent | undefined
  evaluation?: EventEvaluation | undefined
  isStale?: boolean
  withoutProbabilities?: boolean
  /** `undefined`, solange der Name lädt. */
  eventName: (eventId: number) => string | undefined
}>()

const BODY_CELL = 'border-t border-default cell-padding py-3'
const PLACEHOLDER_ROWS = 8

const { t, locale } = useAppI18n()
const { probability, winRate } = useFormat()

const rows = computed(() => {
  const { event } = props
  if (!event) return Array.from({ length: PLACEHOLDER_ROWS }, () => undefined)
  return prizesByWins(event).map((prizes) =>
    sortPrizes(prizes, (id) => props.eventName(id) ?? '', locale.value),
  )
})
const shownProbability = (
  wins: number,
  { winCountProbabilities, winProbability }: EventEvaluation,
) => {
  const entry = winCountProbabilities.find((item) => item.wins === wins)
  return entry && probability(entry.probability, winProbability)
}
</script>

<template>
  <div class="card">
    <div class="relative overflow-x-auto rounded-2xl">
      <table class="w-full border-separate border-spacing-0" :aria-hidden="!event">
        <caption class="px-6 pt-6 pb-4 text-left">
          <h2 class="section-heading">
            {{ withoutProbabilities ? t('detail.prizes') : t('detail.prizesAndProbabilities') }}
          </h2>
          <p v-if="evaluation && !withoutProbabilities" class="mt-1 text-[15px] text-muted">
            {{ t('detail.atWinRate', { rate: winRate(evaluation.winProbability) }) }}
          </p>
          <PlaceholderBar v-else-if="!withoutProbabilities" class="mt-1.5 h-5 w-32" />
        </caption>
        <thead>
          <tr>
            <th scope="col" class="head-cell w-[16%] text-left">
              {{ t('detail.wins') }}
            </th>
            <th v-if="!withoutProbabilities" scope="col" class="head-cell w-[26%] text-right">
              {{ t('detail.probability') }}
            </th>
            <th scope="col" class="head-cell w-[58%] text-left">
              {{ t('detail.prizes') }}
            </th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="(prizes, wins) in rows" :key="wins">
            <th scope="row" :class="BODY_CELL" class="text-left font-semibold">{{ wins }}</th>
            <td
              v-if="!withoutProbabilities"
              :class="[BODY_CELL, { 'text-muted': isStale }]"
              class="text-right tabular-nums"
            >
              <template v-if="evaluation">{{ shownProbability(wins, evaluation) }}</template>
              <PlaceholderBar v-else class="ml-auto h-5 w-14" />
            </td>
            <td :class="BODY_CELL">
              <PrizeList v-if="prizes" :prizes="prizes" :event-name="eventName" />
              <PlaceholderBar v-else class="h-5 w-24" />
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>
