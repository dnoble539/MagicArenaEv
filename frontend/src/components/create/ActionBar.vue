<script setup lang="ts">
import UButton from '@nuxt/ui/components/Button.vue'
import UIcon from '@nuxt/ui/components/Icon.vue'
import { useTemplateRef } from 'vue'
import { RouterLink } from 'vue-router'
import { useStickyBarSpace } from '@/composables/useStickyBarSpace'
import { useAppI18n } from '@/i18n/useAppI18n'

defineProps<{
  errorCount: number
  isSaving: boolean
  /** Kurzfassung der Hinweise, die selbst außerhalb des Fensters stehen können. */
  warnings: readonly string[]
}>()
const emit = defineEmits<{ save: []; nextError: [] }>()

const { t } = useAppI18n()

useStickyBarSpace(useTemplateRef<HTMLElement>('bar'))
</script>

<template>
  <div
    ref="bar"
    class="action-bar -mx-2 flex flex-col gap-3 rounded-t-[1rem] border border-default bg-default p-4 shadow-[0_-6px_20px_rgb(20_27_45/0.08)]"
  >
    <slot />
    <ul v-if="warnings.length > 0" class="flex flex-wrap gap-x-5 gap-y-1">
      <li
        v-for="warning in warnings"
        :key="warning"
        class="inline-flex items-center gap-1.5 font-semibold text-warning"
      >
        <UIcon name="i-lucide-circle-alert" class="size-5 shrink-0" />
        {{ warning }}
      </li>
    </ul>
    <div v-if="errorCount > 0" class="flex flex-wrap items-center gap-x-4 gap-y-1">
      <span class="inline-flex items-center gap-1.5 font-semibold text-error">
        <UIcon name="i-lucide-circle-alert" class="size-5 shrink-0" />
        {{ t('create.actions.errorCount', errorCount) }}
      </span>
      <UButton size="lg" variant="ghost" @click="emit('nextError')">
        {{ t('create.actions.nextError') }}
      </UButton>
    </div>
    <div class="flex flex-wrap items-center gap-x-3 gap-y-2">
      <!-- Nicht `disabled`: Der Button würde beim Speichern den Fokus verlieren. -->
      <UButton
        :aria-disabled="isSaving"
        :icon="isSaving ? 'i-lucide-loader-circle' : undefined"
        :ui="{ leadingIcon: 'animate-spin' }"
        @click="emit('save')"
      >
        {{ isSaving ? t('create.actions.saving') : t('create.actions.save') }}
      </UButton>
      <RouterLink to="/" class="text-link inline-flex min-h-12 items-center px-3 font-semibold">
        {{ t('create.actions.cancel') }}
      </RouterLink>
      <span class="flex-[1_1_220px] text-sm text-muted">{{ t('create.actions.final') }}</span>
    </div>
  </div>
</template>

<style>
/* In niedrigen Fenstern (Zoom, Handy quer) nähme die Leiste zu viel Platz weg, dort klebt sie nicht. */
@media (min-height: 30rem) {
  .action-bar {
    position: sticky;
    bottom: 0;
  }

  html {
    scroll-padding-bottom: calc(var(--action-bar-height, 0px) + 1rem);
  }
}
</style>
