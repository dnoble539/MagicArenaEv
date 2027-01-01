<script setup lang="ts">
import UButton from '@nuxt/ui/components/Button.vue'
import { useAppI18n } from '@/i18n/useAppI18n'

const { t } = useAppI18n()
</script>

<template>
  <UButton :to="{ name: 'create' }" icon="i-lucide-plus">{{ t('common.createEvent') }}</UButton>
</template>
