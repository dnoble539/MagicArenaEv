<script setup lang="ts">
import { RouterLink } from 'vue-router'
import { useAppI18n } from '@/i18n/useAppI18n'
import LanguageSwitch from './LanguageSwitch.vue'

const { t } = useAppI18n()
</script>

<template>
  <header class="border-b border-default bg-default">
    <div class="page-width flex flex-wrap items-center justify-between gap-3 py-3">
      <RouterLink
        to="/"
        class="inline-flex min-h-11 items-center gap-2.5 font-display text-xl font-bold"
      >
        <svg viewBox="0 0 32 32" class="size-8" aria-hidden="true">
          <rect width="32" height="32" rx="8" class="fill-(--ui-text)" />
          <circle cx="9" cy="21" r="3.2" fill="white" />
          <circle cx="16" cy="16" r="3.2" fill="white" />
          <circle cx="23" cy="11" r="3.2" fill="#8FA4FF" />
        </svg>
        {{ t('common.appName') }}
      </RouterLink>
      <LanguageSwitch />
    </div>
  </header>
</template>
