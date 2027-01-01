<script setup lang="ts">
import { computed, watch } from 'vue'
import BackLink from '@/components/BackLink.vue'
import ChartPlaceholder from '@/components/detail/ChartPlaceholder.vue'
import EventFacts from '@/components/detail/EventFacts.vue'
import ExpectedValue from '@/components/detail/ExpectedValue.vue'
import ExpectedValuePlaceholder from '@/components/detail/ExpectedValuePlaceholder.vue'
import PrizeTable from '@/components/detail/PrizeTable.vue'
import WinCountChart from '@/components/detail/WinCountChart.vue'
import WinRateField from '@/components/detail/WinRateField.vue'
import PageHeading from '@/components/PageHeading.vue'
import RetryNote from '@/components/RetryNote.vue'
import StatusNote from '@/components/StatusNote.vue'
import { useAnnouncer } from '@/composables/useAnnouncer'
import { useDetailTexts } from '@/composables/useDetailTexts'
import { useEventDetail } from '@/composables/useEventDetail'
import { useJustCreated } from '@/composables/useJustCreated'
import { useAppI18n } from '@/i18n/useAppI18n'

const props = defineProps<{ eventId: number }>()

const { t } = useAppI18n()
const { announce } = useAnnouncer()

const detail = useEventDetail(props.eventId)
const { winRate, event, evaluation, phase, isStale, eventRetry, evaluationRetry } = detail
const { calculationFailure, notConvertibleText, phaseText } = useDetailTexts(detail)

const heading = computed(() => {
  if (phase.value === 'missing') return t('detail.notFound.title')
  if (event.value) return event.value.name
  return eventRetry.hasFailed.value
    ? t('common.unknownEvent', { id: props.eventId })
    : t('detail.loading')
})
const isLoadingFirstResult = computed(
  () => phase.value === 'loading' || phase.value === 'calculating',
)

const canBeEvaluated = computed(
  () => phase.value !== 'notConvertible' && !eventRetry.hasFailed.value,
)

/** `undefined`, solange die Namen laden; bleiben sie aus, steht dort die Nummer. */
const prizeEventName = (id: number) =>
  detail.prizeEvent(id)?.name ??
  (detail.areNamesLoading.value ? undefined : t('common.unknownEvent', { id }))

const isJustCreated = useJustCreated()
let isCreationAnnounced = !isJustCreated

watch(
  phase,
  () => {
    const text = phaseText()
    if (isCreationAnnounced || isLoadingFirstResult.value) {
      announce(text)
    } else {
      // Erst mit dem Ergebnis, sonst würde die nächste Ansage diese verdrängen.
      isCreationAnnounced = true
      announce(`${t('detail.created.title')}. ${text}`)
    }
  },
  { immediate: true },
)
</script>

<template>
  <BackLink />
  <div class="flex flex-wrap items-end justify-between gap-x-10 gap-y-5">
    <PageHeading :text="heading" />
    <EventFacts v-if="event || phase === 'loading'" :event="event" />
  </div>

  <StatusNote v-if="isJustCreated" tone="success" :title="t('detail.created.title')">
    <template v-if="canBeEvaluated">{{ t('detail.created.text') }}</template>
  </StatusNote>

  <p v-if="phase === 'missing'" class="text-muted">{{ t('detail.notFound.text') }}</p>
  <RetryNote
    v-else-if="eventRetry.hasFailed.value"
    :title="t('detail.loadFailed')"
    :text="t('common.serverUnavailable')"
    :loading="eventRetry.isRetrying.value"
    @retry="eventRetry.retry"
  />
  <template v-else>
    <StatusNote
      v-if="phase === 'notConvertible'"
      tone="warning"
      :title="t('detail.notConvertible.title')"
    >
      {{ notConvertibleText }}
    </StatusNote>
    <template v-else>
      <RetryNote
        v-if="event && evaluationRetry.hasFailed.value"
        :title="calculationFailure.title"
        :text="calculationFailure.text"
        :loading="evaluationRetry.isRetrying.value"
        @retry="evaluationRetry.retry"
      />
      <div class="flex flex-wrap items-stretch gap-6">
        <div class="flex min-w-0 flex-[1_1_320px] flex-col gap-6">
          <WinRateField v-model="winRate" :is-calculating="isStale" />
          <ExpectedValue v-if="evaluation" :evaluation="evaluation" :is-stale="isStale" />
          <ExpectedValuePlaceholder v-else-if="isLoadingFirstResult" />
        </div>
        <WinCountChart
          v-if="evaluation"
          :probabilities="evaluation.winCountProbabilities"
          :win-probability="evaluation.winProbability"
          :is-stale="isStale"
        />
        <ChartPlaceholder v-else-if="isLoadingFirstResult" />
      </div>
    </template>

    <PrizeTable
      :event="event"
      :evaluation="evaluation"
      :is-stale="isStale"
      :without-probabilities="!evaluation && !isLoadingFirstResult"
      :event-name="prizeEventName"
    />
  </template>
</template>
