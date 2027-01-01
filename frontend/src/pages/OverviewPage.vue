<script setup lang="ts">
import { computed, watch } from 'vue'
import { fetchEvents } from '@/api/eventApi'
import CreateEventLink from '@/components/overview/CreateEventLink.vue'
import EventTable from '@/components/overview/EventTable.vue'
import NoEvents from '@/components/overview/NoEvents.vue'
import PageHeading from '@/components/PageHeading.vue'
import RetryNote from '@/components/RetryNote.vue'
import { useAnnouncer } from '@/composables/useAnnouncer'
import { useRequest } from '@/composables/useRequest'
import { useRetry } from '@/composables/useRetry'
import { sortByName } from '@/domain/events'
import { useAppI18n } from '@/i18n/useAppI18n'

const { t, locale } = useAppI18n()
const { announce } = useAnnouncer()

const { data, status, run } = useRequest(fetchEvents)
const { hasFailed, isRetrying, retry } = useRetry(status, run)
const events = computed(() => data.value && sortByName(data.value, locale.value))
const isEmpty = computed(() => data.value?.length === 0)

const statusText = () => {
  if (status.value === 'error') {
    return `${t('overview.failed')}. ${t('common.serverUnavailable')}`
  }
  if (!data.value) return t('overview.loading')
  return isEmpty.value ? t('overview.empty.title') : t('overview.loaded', data.value.length)
}
watch(status, () => {
  announce(statusText())
})

void run()
</script>

<template>
  <div class="flex flex-wrap items-end justify-between gap-4">
    <div class="flex flex-col gap-2">
      <PageHeading :text="t('overview.title')" />
      <p class="max-w-[52ch] text-muted">{{ t('overview.intro') }}</p>
    </div>
    <CreateEventLink v-if="!isEmpty" />
  </div>
  <RetryNote
    v-if="hasFailed"
    :title="t('overview.failed')"
    :text="t('common.serverUnavailable')"
    :loading="isRetrying"
    @retry="retry"
  />
  <NoEvents v-else-if="isEmpty" />
  <template v-else>
    <p v-if="!events" class="sr-only">{{ t('overview.loading') }}</p>
    <EventTable :events="events" />
  </template>
</template>
