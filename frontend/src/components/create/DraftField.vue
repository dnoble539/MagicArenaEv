<script setup lang="ts">
import UFormField from '@nuxt/ui/components/FormField.vue'
import UIcon from '@nuxt/ui/components/Icon.vue'

/** Formularfeld, dessen Fehler den Hinweis ersetzt und nicht nur an der Farbe erkennbar ist. */
defineProps<{ label?: string; help?: string; error: string | undefined }>()
</script>

<template>
  <UFormField
    :label="label"
    :help="help"
    :error="error ?? false"
    :ui="{ label: 'leading-normal', container: 'mt-1.5' }"
  >
    <slot />
    <template #error>
      <span class="flex items-start gap-1.5 leading-[1.35]">
        <UIcon name="i-lucide-circle-alert" class="mt-px size-[18px] shrink-0" />
        <span class="min-w-0 wrap-anywhere">{{ error }}</span>
      </span>
    </template>
  </UFormField>
</template>
