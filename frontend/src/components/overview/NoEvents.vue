<script setup lang="ts">
import RecordPips from '@/components/RecordPips.vue'
import { useAppI18n } from '@/i18n/useAppI18n'
import CreateEventLink from './CreateEventLink.vue'

const { t } = useAppI18n()
</script>

<template>
  <section class="card flex flex-col items-center gap-4 px-6 py-14 text-center">
    <RecordPips :count="0" :of="7" kind="win" />
    <h2 class="section-heading">{{ t('overview.empty.title') }}</h2>
    <p class="max-w-[46ch] text-muted">{{ t('overview.empty.text') }}</p>
    <CreateEventLink />
  </section>
</template>
