<script setup lang="ts">
import UIcon from '@nuxt/ui/components/Icon.vue'
import { computed, useId } from 'vue'
import CurrencyIcon from '@/components/CurrencyIcon.vue'
import MoneyAmount from '@/components/MoneyAmount.vue'
import { outcomeOf } from '@/domain/evaluation'
import type { EventEvaluation } from '@/domain/events'
import { useAppI18n } from '@/i18n/useAppI18n'
import { useFormat } from '@/i18n/useFormat'

const props = defineProps<{ evaluation: EventEvaluation; isStale: boolean }>()

const LONG_AMOUNT = 11
const TONES = {
  gain: { text: 'text-success', badge: 'bg-success-tint', icon: 'i-lucide-trending-up' },
  loss: { text: 'text-error', badge: 'bg-error-tint', icon: 'i-lucide-trending-down' },
  even: { text: 'text-default', badge: 'bg-muted', icon: 'i-lucide-equal' },
}

const { t } = useAppI18n()
const { signedAmount, winRate } = useFormat()
const headingId = useId()

const net = computed(() => props.evaluation.expectedNetWinnings)
const shownAmount = computed(() => signedAmount(net.value.amount))
const outcome = computed(() => outcomeOf(net.value.amount))
const tone = computed(() =>
  props.isStale
    ? { ...TONES[outcome.value], text: 'text-muted', badge: 'bg-muted' }
    : TONES[outcome.value],
)
</script>

<template>
  <section :aria-labelledby="headingId" class="card flex flex-1 flex-col gap-5 p-6">
    <div class="flex flex-col gap-1">
      <h2 :id="headingId" class="section-heading">{{ t('detail.expectedValue.title') }}</h2>
      <p class="text-[15px] text-muted">
        {{ t('detail.expectedValue.perEntry', { rate: winRate(evaluation.winProbability) }) }}
      </p>
    </div>
    <div class="flex flex-col items-start gap-2">
      <p class="flex flex-wrap items-center gap-x-2.5 leading-[1.1]" :class="tone.text">
        <strong
          class="font-semibold tracking-[-0.02em] wrap-anywhere"
          :class="
            shownAmount.length < LONG_AMOUNT
              ? 'text-[clamp(36px,5vw,48px)]'
              : 'text-[clamp(24px,6.5vw,32px)]'
          "
          >{{ shownAmount }}</strong
        >
        <CurrencyIcon :currency="net.currency" class="text-3xl" />
      </p>
      <p
        class="inline-flex items-center gap-2 rounded-[8px] px-3 py-1.5 font-semibold"
        :class="[tone.text, tone.badge]"
      >
        <UIcon :name="tone.icon" class="size-5 shrink-0" />
        <span class="first-letter:uppercase">{{ t(`detail.outcome.${outcome}`) }}</span>
      </p>
    </div>
    <dl class="mt-auto flex flex-col gap-2 border-t border-default pt-4">
      <div class="flex flex-wrap justify-between gap-x-4">
        <dt class="text-muted">{{ t('detail.expectedValue.prizeValue') }}</dt>
        <dd class="ml-auto font-semibold tabular-nums">
          <MoneyAmount :money="evaluation.expectedPrizeValue" />
        </dd>
      </div>
      <div class="flex flex-wrap justify-between gap-x-4">
        <dt class="text-muted">{{ t('common.entryFee') }}</dt>
        <dd class="ml-auto font-semibold tabular-nums">
          <MoneyAmount
            :money="{ ...evaluation.entryFee, amount: -evaluation.entryFee.amount }"
            signed
          />
        </dd>
      </div>
    </dl>
  </section>
</template>
