<script setup lang="ts">
import BackLink from '@/components/BackLink.vue'
import PageHeading from '@/components/PageHeading.vue'
import { useAppI18n } from '@/i18n/useAppI18n'

const { t } = useAppI18n()
</script>

<template>
  <PageHeading :text="t('common.pageNotFound.title')" />
  <p class="text-muted">{{ t('common.pageNotFound.text') }}</p>
  <BackLink />
</template>
