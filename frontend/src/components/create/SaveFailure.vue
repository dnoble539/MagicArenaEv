<script setup lang="ts">
import StatusNote from '@/components/StatusNote.vue'
import { useAppI18n } from '@/i18n/useAppI18n'

defineProps<{ reason: string; details: readonly string[] }>()

const { t } = useAppI18n()
</script>

<template>
  <StatusNote tone="error" :title="t('create.failed.title')">
    {{ reason }}
    {{ t('create.failed.inputKept') }}
    <ul v-if="details.length > 0" class="mt-1 list-disc ps-5">
      <li v-for="detail in details" :key="detail">{{ detail }}</li>
    </ul>
  </StatusNote>
</template>
