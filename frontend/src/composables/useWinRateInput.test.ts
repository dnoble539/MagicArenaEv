import { describe, expect, it } from 'vitest'
import { nextTick, ref } from 'vue'
import type { Locale } from '@/domain/locale'
import { useAppI18n } from '@/i18n/useAppI18n'
import { withSetup } from '@/test/render'
import { useWinRateInput } from './useWinRateInput'

const setup = (locale: Locale = 'de', start = 50) => {
  const winRate = ref(start)
  const input = withSetup(() => ({ ...useWinRateInput(winRate), locale: useAppI18n().locale }), {
    locale,
  })
  return { winRate, ...input }
}

describe('useWinRateInput', () => {
  it('starts with the formatted win rate', () => {
    expect(setup().text.value).toBe('50')
    expect(setup('de', 57.5).text.value).toBe('57,5')
  })

  it('takes over a new win rate only on commit and then formats the text', () => {
    const { winRate, text, commit } = setup()
    text.value = ' 57,50 '
    expect(winRate.value).toBe(50)
    commit()
    expect(winRate.value).toBe(57.5)
    expect(text.value).toBe('57,5')
  })

  it('reads the text in the language of the page', () => {
    const { winRate, text, commit } = setup('en')
    text.value = '57.5'
    commit()
    expect(winRate.value).toBe(57.5)
  })

  it('remembers an invalid text until a valid one is committed', () => {
    const { winRate, text, invalidText, commit } = setup()
    text.value = '101'
    expect(invalidText.value).toBeUndefined()
    commit()
    expect(invalidText.value).toBe('101')
    expect(text.value).toBe('101')
    expect(winRate.value).toBe(50)

    text.value = '60'
    expect(invalidText.value).toBe('101')
    commit()
    expect(invalidText.value).toBeUndefined()
    expect(winRate.value).toBe(60)
  })

  it('rewrites the text when the language changes', async () => {
    const { winRate, text, locale, commit } = setup()
    text.value = '57,5'
    commit()
    locale.value = 'en'
    await nextTick()
    expect(text.value).toBe('57.5')
    expect(winRate.value).toBe(57.5)
  })

  it('leaves an invalid text alone when the language changes', async () => {
    const { text, locale, commit } = setup()
    text.value = 'viel'
    commit()
    locale.value = 'en'
    await nextTick()
    expect(text.value).toBe('viel')
  })
})
