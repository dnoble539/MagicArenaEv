<script setup lang="ts">
import { computed, watchEffect } from 'vue'
import { useAppI18n } from '@/i18n/useAppI18n'

const props = defineProps<{ text: string }>()

const LONG_TEXT = 60

const { t } = useAppI18n()
const isLong = computed(() => props.text.length >= LONG_TEXT)

watchEffect(() => {
  document.title = `${props.text} – ${t('common.appName')}`
})
</script>

<template>
  <h1
    tabindex="-1"
    class="font-display font-bold tracking-[-0.01em] text-balance wrap-anywhere outline-none"
    :class="isLong ? 'text-xl leading-snug' : 'text-3xl leading-[1.1] sm:text-[42px]'"
  >
    {{ text }}
  </h1>
</template>
