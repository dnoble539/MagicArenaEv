/**
 * Ob das Event gerade angelegt wurde. Die Anlegen-Seite gibt das im Verlaufseintrag mit, hier wird
 * es gelöscht, damit die Meldung beim Neuladen und beim Zurückgehen nicht wieder erscheint.
 */
export function useJustCreated(): boolean {
  const state = window.history.state as Record<string, unknown> | null
  if (state?.['created'] !== true) return false
  // Nicht entfernen: Der Router ergänzt fehlende Schlüssel aus seiner eigenen Kopie.
  window.history.replaceState({ ...state, created: false }, '')
  return true
}
