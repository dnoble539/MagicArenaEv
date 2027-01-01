import { describe, expect, it } from 'vitest'
import { messages } from './messages'

const flatten = (node: unknown, path = ''): Map<string, string> => {
  if (typeof node === 'string') return new Map([[path, node]])
  return new Map(
    Object.entries(node as Record<string, unknown>).flatMap(([key, value]) => [
      ...flatten(value, path ? `${path}.${key}` : key),
    ]),
  )
}
const placeholders = (text: string) => [...new Set(text.match(/\{\w+\}/g) ?? [])].sort()

const de = flatten(messages.de)
const en = flatten(messages.en)

describe('translations', () => {
  it('have the same keys in every language', () => {
    expect([...en.keys()].sort()).toEqual([...de.keys()].sort())
  })

  it.each([...de.keys()])('%s is filled in and uses the same placeholders', (key) => {
    expect(de.get(key)?.trim()).not.toBe('')
    expect(en.get(key)?.trim()).not.toBe('')
    expect(placeholders(en.get(key) ?? '')).toEqual(placeholders(de.get(key) ?? ''))
    expect(en.get(key)?.split('|').length).toBe(de.get(key)?.split('|').length)
  })
})
