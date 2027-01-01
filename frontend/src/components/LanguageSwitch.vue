<script setup lang="ts">
import { LOCALES } from '@/domain/locale'
import type { Locale } from '@/domain/locale'
import { useAppI18n } from '@/i18n/useAppI18n'

const { t, locale } = useAppI18n()

// Jede Sprache steht in ihrer eigenen Sprache da und wird deshalb nicht übersetzt.
const NAMES: Record<Locale, string> = { de: 'Deutsch', en: 'English' }
</script>

<template>
  <div role="group" :aria-label="t('common.language')" class="flex gap-1 rounded-xl bg-muted p-1">
    <button
      v-for="option in LOCALES"
      :key="option"
      type="button"
      :lang="option"
      :aria-pressed="option === locale"
      class="min-h-11 min-w-11 cursor-pointer rounded-lg px-3 text-[15px] font-semibold aria-pressed:bg-inverted aria-pressed:text-inverted"
      @click="locale = option"
    >
      {{ option.toUpperCase() }}
      <span class="sr-only">{{ NAMES[option] }}</span>
    </button>
  </div>
</template>
