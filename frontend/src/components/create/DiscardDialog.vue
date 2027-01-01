<script setup lang="ts">
import UButton from '@nuxt/ui/components/Button.vue'
import UModal from '@nuxt/ui/components/Modal.vue'
import { useAppI18n } from '@/i18n/useAppI18n'

const props = defineProps<{ open: boolean; isSaving: boolean }>()
const emit = defineEmits<{ answer: [discard: boolean] }>()

const { t } = useAppI18n()

let isDiscarding = false
function discard() {
  isDiscarding = true
  emit('answer', true)
}

const content = {
  role: 'alertdialog',
  // Beim Verwerfen gehört der Fokus der nächsten Seite, nicht dem Element von vorher.
  onCloseAutoFocus: (event: Event) => {
    if (isDiscarding) event.preventDefault()
  },
}
</script>

<template>
  <UModal
    :open="props.open"
    :title="t('create.discard.title')"
    :description="isSaving ? t('create.discard.textWhileSaving') : t('create.discard.text')"
    :close="false"
    :content="content"
    :ui="{
      overlay: 'bg-inverted/55',
      content: 'max-w-[440px] divide-y-0 rounded-[1rem] ring-0',
      header: 'min-h-0 p-6 pb-0 sm:px-6',
      title: 'section-heading font-bold',
      description: 'mt-4 text-base text-default',
      footer: 'flex-wrap gap-3 p-6 pt-4 sm:px-6',
    }"
    @update:open="emit('answer', false)"
  >
    <template #footer>
      <UButton @click="emit('answer', false)">{{ t('create.discard.keep') }}</UButton>
      <UButton variant="outline" @click="discard">{{ t('create.discard.confirm') }}</UButton>
    </template>
  </UModal>
</template>
