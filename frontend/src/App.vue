<script setup lang="ts">
import UApp from '@nuxt/ui/components/App.vue'
import * as uiLocales from '@nuxt/ui/locale'
import { nextTick, watch } from 'vue'
import { RouterView, START_LOCATION, useRouter } from 'vue-router'
import AppHeader from '@/components/AppHeader.vue'
import { focusHeading } from '@/composables/useFieldFocus'
import { useAnnouncer } from '@/composables/useAnnouncer'
import { useAppI18n } from '@/i18n/useAppI18n'

const { locale } = useAppI18n()
const { announce, announcement } = useAnnouncer()

// Eine alte Ansage stünde sonst auf der neuen Seite oder in der falschen Sprache.
const clearAnnouncement = () => {
  announce('')
}
watch(locale, clearAnnouncement)

useRouter().afterEach(async (to, from, failure) => {
  if (failure || from === START_LOCATION || to.path === from.path) return
  clearAnnouncement()
  await nextTick()
  focusHeading()
})
</script>

<template>
  <UApp :locale="uiLocales[locale]" :toaster="null">
    <AppHeader />
    <main class="page-width flex flex-col gap-6 pt-6 pb-16 sm:pt-10">
      <RouterView v-slot="{ Component, route }">
        <component :is="Component" :key="route.path" />
      </RouterView>
    </main>
    <div role="status" class="sr-only" data-testid="announcer">{{ announcement }}</div>
  </UApp>
</template>
