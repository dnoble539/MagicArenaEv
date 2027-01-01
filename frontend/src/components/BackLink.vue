<script setup lang="ts">
import UIcon from '@nuxt/ui/components/Icon.vue'
import { RouterLink } from 'vue-router'
import { useAppI18n } from '@/i18n/useAppI18n'

const { t } = useAppI18n()
</script>

<template>
  <RouterLink
    to="/"
    class="text-link inline-flex min-h-11 items-center gap-2 self-start font-semibold"
  >
    <UIcon name="i-lucide-arrow-left" class="size-5" />
    {{ t('common.allEvents') }}
  </RouterLink>
</template>
