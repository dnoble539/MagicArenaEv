import { beforeEach, describe, expect, it, vi } from 'vitest'
import { nextTick } from 'vue'
import { createAppI18n, detectLocale } from './index'

describe('detectLocale', () => {
  it.each([
    ['en', ['de-DE'], 'en'],
    [null, ['de-AT', 'en'], 'de'],
    [null, ['fr-FR', 'de'], 'de'],
    [null, ['fr-FR'], 'en'],
    [null, [], 'en'],
    ['klingonisch', ['de'], 'de'],
  ] as const)('stored %s and browser %j give %s', (stored, browser, expected) => {
    expect(detectLocale(stored, browser)).toBe(expected)
  })
})

describe('createAppI18n', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('sets the document language and remembers a change', async () => {
    const i18n = createAppI18n('de')
    expect(document.documentElement.lang).toBe('de')
    i18n.global.locale.value = 'en'
    await nextTick()
    expect(document.documentElement.lang).toBe('en')
    expect(localStorage.getItem('locale')).toBe('en')
  })

  it('works without access to the storage, e.g. when cookies are blocked', () => {
    vi.spyOn(window, 'localStorage', 'get').mockImplementation(() => {
      throw new DOMException('denied', 'SecurityError')
    })
    const i18n = createAppI18n()
    i18n.global.locale.value = 'de'
    expect(document.documentElement.lang).toBe('de')
    vi.restoreAllMocks()
  })

  it('does not store the detected language', () => {
    createAppI18n('de')
    expect(localStorage.getItem('locale')).toBeNull()
  })
})
