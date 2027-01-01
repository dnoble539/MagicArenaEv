import type { Locale } from '@/domain/locale'
import de from './de'
import en from './en'

export type Messages = typeof de

export const messages: Record<Locale, Messages> = { de, en }
