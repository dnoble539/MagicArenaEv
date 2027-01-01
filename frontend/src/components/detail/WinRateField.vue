<script setup lang="ts">
import UFormField from '@nuxt/ui/components/FormField.vue'
import UIcon from '@nuxt/ui/components/Icon.vue'
import UInput from '@nuxt/ui/components/Input.vue'
import { watch } from 'vue'
import { useAnnouncer } from '@/composables/useAnnouncer'
import { useWinRateInput } from '@/composables/useWinRateInput'
import { useAppI18n } from '@/i18n/useAppI18n'

defineProps<{ isCalculating: boolean }>()
/** In Prozent, ändert sich erst beim Verlassen des Felds oder mit Enter. */
const winRate = defineModel<number>({ required: true })

const { t } = useAppI18n()
const { announce } = useAnnouncer()
const { text, invalidText, commit } = useWinRateInput(winRate)

watch(invalidText, (invalid) => {
  if (invalid !== undefined) announce(t('detail.winRate.invalid'))
})
</script>

<template>
  <div class="card @container p-6">
    <UFormField
      :label="t('detail.winRate.label')"
      :error="invalidText !== undefined"
      :help="invalidText === undefined ? t('detail.winRate.help') : undefined"
      :ui="{ label: 'text-base', container: 'mt-2.5', help: 'mt-2.5' }"
    >
      <div class="flex flex-wrap items-center gap-3">
        <UInput
          v-model="text"
          inputmode="decimal"
          class="w-37"
          :ui="{
            base: 'h-15 ps-4 pe-12 text-[28px] font-semibold aria-invalid:ring-2',
            trailing: 'pointer-events-none pe-4 text-2xl text-muted',
          }"
          @blur="commit"
          @keydown.enter="commit"
        >
          <template #trailing>%</template>
        </UInput>
        <span
          v-if="isCalculating"
          class="inline-flex items-center gap-2 text-base font-medium text-primary-strong"
        >
          <UIcon name="i-lucide-loader-circle" class="size-5 animate-spin" />
          <!-- Ohne Platz nur das Symbol: Eine neue Zeile ließe alles darunter springen. -->
          <span class="@max-[330px]:sr-only">{{ t('detail.recalculating') }}</span>
        </span>
      </div>
      <template v-if="invalidText !== undefined" #error>
        <span class="flex items-center gap-1.5">
          <UIcon name="i-lucide-circle-alert" class="size-4.5 shrink-0" />
          {{ t('detail.winRate.invalid') }}
        </span>
      </template>
    </UFormField>
  </div>
</template>
