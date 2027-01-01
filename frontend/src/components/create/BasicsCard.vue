<script setup lang="ts">
import UInput from '@nuxt/ui/components/Input.vue'
import { computed, useId } from 'vue'
import type { EventDraftForm } from '@/composables/useEventDraft'
import { fieldId } from '@/composables/useFieldFocus'
import { MAX_LOSSES, MAX_WINS } from '@/domain/eventDraft'
import { useAppI18n } from '@/i18n/useAppI18n'
import DraftField from './DraftField.vue'
import MoneyField from './MoneyField.vue'

const props = defineProps<{ form: EventDraftForm }>()

const { t } = useAppI18n()

const entryFeeId = useId()
const draft = computed(() => props.form.draft.value)
</script>

<template>
  <section class="card flex flex-col gap-5 p-[clamp(1rem,2.4vw,1.5rem)]">
    <div class="flex flex-col gap-1">
      <h2 class="section-heading">{{ t('create.basics.title') }}</h2>
      <p class="text-muted">{{ t('create.basics.allRequired') }}</p>
    </div>
    <div class="flex flex-wrap gap-x-4 gap-y-5">
      <div class="flex min-w-0 flex-[1_1_300px] flex-wrap gap-x-4 gap-y-5">
        <DraftField
          class="min-w-0 flex-[1_1_128px]"
          :label="t('common.maxWins')"
          :help="t('create.basics.range', { min: 1, max: MAX_WINS })"
          :error="form.errorOf('maxWins')"
        >
          <UInput
            :id="fieldId('maxWins')"
            :model-value="draft.maxWins"
            inputmode="numeric"
            class="w-full"
            @update:model-value="form.setMaxWins($event)"
            @blur="form.leave('maxWins')"
          />
        </DraftField>
        <DraftField
          class="min-w-0 flex-[1_1_128px]"
          :label="t('common.maxLosses')"
          :help="t('create.basics.range', { min: 1, max: MAX_LOSSES })"
          :error="form.errorOf('maxLosses')"
        >
          <UInput
            :id="fieldId('maxLosses')"
            :model-value="draft.maxLosses"
            inputmode="numeric"
            class="w-full"
            @update:model-value="form.update({ maxLosses: $event })"
            @blur="form.leave('maxLosses')"
          />
        </DraftField>
      </div>
      <div role="group" :aria-labelledby="entryFeeId" class="min-w-0 flex-[1_1_300px]">
        <span :id="entryFeeId" class="mb-1.5 block text-[15px] leading-normal font-semibold">
          {{ t('common.entryFee') }}
        </span>
        <MoneyField
          :amount="draft.entryFee.amount"
          :currency="draft.entryFee.currency"
          :input-id="fieldId('entryFee')"
          :amount-label="t('create.basics.entryFeeAmount')"
          :currency-label="t('create.basics.entryFeeCurrency')"
          :help="t('create.basics.zeroOrMore')"
          :error="form.errorOf('entryFee')"
          @update:amount="form.update({ entryFee: { ...draft.entryFee, amount: $event } })"
          @update:currency="form.update({ entryFee: { ...draft.entryFee, currency: $event } })"
          @leave="form.leave('entryFee')"
        />
      </div>
      <DraftField
        class="min-w-0 basis-full"
        :label="t('create.basics.name')"
        :error="form.errorOf('name')"
      >
        <UInput
          :id="fieldId('name')"
          :model-value="draft.name"
          class="w-full"
          @update:model-value="form.update({ name: $event })"
          @blur="form.leave('name')"
        />
      </DraftField>
    </div>
  </section>
</template>
