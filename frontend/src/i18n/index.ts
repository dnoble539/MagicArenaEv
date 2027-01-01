import { watch } from 'vue'
import { createI18n } from 'vue-i18n'
import { LOCALES } from '@/domain/locale'
import type { Locale } from '@/domain/locale'
import { messages } from './messages'

const STORAGE_KEY = 'locale'

/** Blockiert der Browser alle Cookies, wirft schon der Zugriff auf `localStorage`. */
function withStorage<T>(access: (storage: Storage) => T): T | null {
  try {
    return access(localStorage)
  } catch {
    return null
  }
}

const asLocale = (tag: string | null): Locale | undefined =>
  LOCALES.find((locale) => locale === tag?.split('-')[0]?.toLowerCase())

export function detectLocale(stored: string | null, browser: readonly string[]): Locale {
  return asLocale(stored) ?? browser.map(asLocale).find(Boolean) ?? 'en'
}

export function createAppI18n(
  locale: Locale = detectLocale(
    withStorage((storage) => storage.getItem(STORAGE_KEY)),
    navigator.languages,
  ),
) {
  const i18n = createI18n<[(typeof messages)['de']], Locale, false>({
    // In v11 noch nötig, erst v12 kennt nur noch diesen Modus.
    // eslint-disable-next-line @typescript-eslint/no-deprecated
    legacy: false,
    locale,
    messages,
  })
  document.documentElement.lang = locale
  watch(
    i18n.global.locale,
    (current) => {
      document.documentElement.lang = current
      withStorage((storage) => {
        storage.setItem(STORAGE_KEY, current)
      })
    },
    { flush: 'sync' },
  )
  return i18n
}
