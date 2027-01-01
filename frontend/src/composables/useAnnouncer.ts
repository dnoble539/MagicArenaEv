import { nextTick, readonly, ref } from 'vue'

const announcement = ref('')
let pending = ''

/**
 * Ansagen für Screenreader. Die Region dazu steht dauerhaft in `App.vue`. Sie wird erst geleert,
 * damit auch ein wiederholter Text vorgelesen wird.
 */
function announce(text: string): void {
  pending = text
  announcement.value = ''
  void nextTick(() => {
    announcement.value = pending
  })
}

export const useAnnouncer = () => ({ announce, announcement: readonly(announcement) })
