<script setup lang="ts">
import UButton from '@nuxt/ui/components/Button.vue'
import { useAppI18n } from '@/i18n/useAppI18n'
import StatusNote from './StatusNote.vue'

const props = defineProps<{ title: string; text: string; loading: boolean }>()
const emit = defineEmits<{ retry: [] }>()

const { t } = useAppI18n()

function retry() {
  if (!props.loading) emit('retry')
}
</script>

<template>
  <StatusNote tone="error" :title="title">
    {{ text }}
    <template #action>
      <!-- Nicht `disabled`: Der Button würde beim Laden den Fokus verlieren. -->
      <UButton
        variant="outline"
        :aria-disabled="loading"
        :icon="loading ? 'i-lucide-loader-circle' : undefined"
        :ui="{ leadingIcon: 'animate-spin' }"
        @click="retry"
      >
        {{ t('common.retry') }}
      </UButton>
    </template>
  </StatusNote>
</template>
