import { onMounted, onUnmounted } from 'vue'

/**
 * Verschiebt eine Änderung, bis ein laufender Klick beendet ist. Ein Fehlertext, der beim Verlassen
 * eines Felds zwischen Drücken und Loslassen erscheint, schiebt sonst den Button unter dem Zeiger
 * weg, und der Klick geht verloren.
 */
export function useAfterClick() {
  let isPressed = false
  let waiting: (() => void)[] = []

  const press = () => {
    isPressed = true
  }
  const release = () => {
    isPressed = false
    // Das `click`-Ereignis folgt erst nach `pointerup`.
    setTimeout(() => {
      const callbacks = waiting
      waiting = []
      for (const callback of callbacks) callback()
    })
  }

  onMounted(() => {
    document.addEventListener('pointerdown', press, true)
    document.addEventListener('pointerup', release, true)
    document.addEventListener('pointercancel', release, true)
  })
  onUnmounted(() => {
    document.removeEventListener('pointerdown', press, true)
    document.removeEventListener('pointerup', release, true)
    document.removeEventListener('pointercancel', release, true)
  })

  return (callback: () => void) => {
    if (isPressed) waiting.push(callback)
    else callback()
  }
}
