import { useI18n } from 'vue-i18n'
import type { Locale } from '@/domain/locale'
import type { Messages } from './messages'

/** `useI18n` mit geprüften Schlüsseln und Sprachen. */
export const useAppI18n = () => useI18n<{ message: Messages }, Locale>({ useScope: 'global' })
