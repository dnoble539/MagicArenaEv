<script setup lang="ts">
import UIcon from '@nuxt/ui/components/Icon.vue'

/** Stehende Meldung. Angesagt wird sie über `useAnnouncer`, nicht über eine eigene Rolle. */
defineProps<{ tone: 'error' | 'warning' | 'success'; title: string }>()

const TONES = {
  error: { box: 'bg-error-tint', accent: 'text-error', icon: 'i-lucide-circle-alert' },
  warning: { box: 'bg-warning-tint', accent: 'text-warning', icon: 'i-lucide-circle-alert' },
  success: { box: 'bg-success-tint', accent: 'text-success', icon: 'i-lucide-circle-check' },
}
</script>

<template>
  <div
    class="flex flex-wrap items-center gap-x-4 gap-y-3 rounded-xl border border-transparent px-5 py-4"
    :class="TONES[tone].box"
  >
    <UIcon :name="TONES[tone].icon" class="size-6 shrink-0" :class="TONES[tone].accent" />
    <div class="min-w-0 flex-[1_1_16rem] wrap-anywhere">
      <strong class="block font-semibold" :class="TONES[tone].accent">{{ title }}</strong>
      <slot />
    </div>
    <slot name="action" />
  </div>
</template>
