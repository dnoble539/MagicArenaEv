<script setup lang="ts">
import { useElementSize } from '@vueuse/core'
import { computed, ref, useTemplateRef } from 'vue'
import { axisLabelStep, chartLabels, probabilityScale } from '@/domain/evaluation'
import type { WinCountProbability } from '@/domain/events'
import { useAppI18n } from '@/i18n/useAppI18n'
import { useFormat } from '@/i18n/useFormat'

const props = defineProps<{
  probabilities: readonly WinCountProbability[]
  winProbability: number
  isStale: boolean
}>()

const MAX_BAR_WIDTH = 28
const CORNER_RADIUS = 4

const { t } = useAppI18n()
const format = useFormat()
const { width, height } = useElementSize(useTemplateRef('plot'))
/** Der Balken unter dem Zeiger oder der zuletzt angetippte. */
const active = ref<number>()

const values = computed(() => props.probabilities.map(({ probability }) => probability))
const scale = computed(() => probabilityScale(values.value))
const slotWidth = computed(() => width.value / values.value.length)
const pixels = (probability: number) => (probability / scale.value.top) * height.value
const percent = (probability: number) => `${(probability / scale.value.top) * 100}%`
/** Mitte einer 1 px starken Linie, auch am oberen Rand ganz im Bild. */
const lineY = (probability: number) => Math.max(height.value - pixels(probability) - 0.5, 0.5)

const bars = computed(() => {
  const barWidth = Math.min(MAX_BAR_WIDTH, slotWidth.value * 0.7)
  return values.value
    .map((probability, index) => ({
      index,
      x: (index + 0.5) * slotWidth.value - barWidth / 2,
      y: height.value - pixels(probability),
      width: barWidth,
      // Ragt unten über den Rand, damit nur die oberen Ecken rund sind.
      height: pixels(probability) + CORNER_RADIUS,
      isEmpty: probability === 0,
    }))
    .filter((bar) => !bar.isEmpty)
})
const labels = computed(() =>
  chartLabels(values.value, slotWidth.value, active.value).map(({ index, center }) => {
    const probability = values.value[index] ?? 0
    return {
      index,
      center,
      text: format.probability(probability, props.winProbability),
      bottom: pixels(probability) + 6,
    }
  }),
)
/** Gezählt ab der vollen Siegzahl, sie ist immer beschriftet. */
const hasAxisLabel = (index: number) =>
  (values.value.length - 1 - index) % axisLabelStep(slotWidth.value) === 0

function leave(event: PointerEvent) {
  // Nach einem Antippen bleibt der Wert stehen, sonst wäre er mit dem Finger wieder weg.
  if (event.pointerType !== 'touch') active.value = undefined
}
</script>

<template>
  <section class="card flex min-w-0 flex-[2_1_480px] flex-col gap-6 p-6">
    <div class="flex flex-col gap-1">
      <h2 class="section-heading">{{ t('detail.chart.title') }}</h2>
      <p class="text-[15px] text-muted">
        {{ t('detail.atWinRate', { rate: format.winRate(winProbability) }) }}
      </p>
      <p class="sr-only">{{ t('detail.chart.seeTable') }}</p>
    </div>
    <div
      aria-hidden="true"
      class="grid min-h-[340px] flex-1 grid-cols-[44px_minmax(0,1fr)] grid-rows-[minmax(0,1fr)_auto_auto] gap-2"
    >
      <div class="relative text-sm whitespace-nowrap text-muted tabular-nums">
        <span
          v-for="tick in scale.ticks"
          :key="tick"
          data-part="tick"
          class="absolute right-0 translate-y-1/2"
          :style="{ bottom: percent(tick) }"
          >{{ format.winRate(tick) }}</span
        >
      </div>
      <!-- Die Farbe steht außen: So ersetzt sie der Windows-Kontrastmodus auch für die Balken. -->
      <div
        ref="plot"
        class="relative"
        :class="isStale ? 'text-(--ui-border-accented)' : 'text-primary'"
        @pointerleave="leave"
      >
        <svg class="absolute inset-0 overflow-hidden" :width="width" :height="height">
          <line
            v-for="tick in scale.ticks"
            :key="tick"
            x1="0"
            :x2="width"
            :y1="lineY(tick)"
            :y2="lineY(tick)"
            class="stroke-(--ui-border)"
          />
          <rect
            v-for="bar in bars"
            :key="bar.index"
            :x="bar.x"
            :y="bar.y"
            :width="bar.width"
            :height="bar.height"
            :rx="CORNER_RADIUS"
            fill="currentColor"
          />
        </svg>
        <span
          v-for="label in labels"
          :key="label.index"
          data-part="value"
          class="absolute -translate-x-1/2 rounded-sm bg-default px-[3px] text-sm font-semibold whitespace-nowrap"
          :class="isStale ? 'text-muted' : 'text-default'"
          :style="{ left: `${label.center}px`, bottom: `${label.bottom}px` }"
          >{{ label.text }}</span
        >
        <div class="absolute inset-0 flex">
          <div
            v-for="(_, index) in values"
            :key="index"
            data-part="column"
            class="flex-1"
            @pointerenter="active = index"
          />
        </div>
      </div>
      <div class="col-start-2 flex text-[15px] font-semibold">
        <span
          v-for="({ wins }, index) in probabilities"
          :key="wins"
          class="flex min-w-0 flex-1 justify-center"
        >
          <span v-if="hasAxisLabel(index)" data-part="wins">{{ wins }}</span>
        </span>
      </div>
      <span class="col-start-2 text-center text-sm text-muted">{{ t('detail.wins') }}</span>
    </div>
  </section>
</template>
