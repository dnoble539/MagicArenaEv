import { onMounted, onUnmounted } from 'vue'
import type { Ref } from 'vue'

const PROPERTY = '--action-bar-height'

/**
 * Gibt die Höhe der klebenden Aktionsleiste an das CSS weiter. Als `scroll-padding-bottom` sorgt sie
 * dafür, dass die Leiste kein fokussiertes Feld verdeckt (WCAG 2.4.11).
 */
export function useStickyBarSpace(bar: Readonly<Ref<HTMLElement | null>>) {
  const { style } = document.documentElement
  const observer = new ResizeObserver(() => {
    style.setProperty(PROPERTY, `${bar.value?.offsetHeight ?? 0}px`)
  })

  onMounted(() => {
    if (bar.value) observer.observe(bar.value)
  })
  onUnmounted(() => {
    observer.disconnect()
    style.removeProperty(PROPERTY)
  })
}
