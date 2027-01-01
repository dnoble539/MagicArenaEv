import { readFileSync } from 'node:fs'
import { AxeBuilder } from '@axe-core/playwright'
import { test as base, expect } from '@playwright/test'
import type { Page, Route } from '@playwright/test'

const fixture = (name: string): unknown =>
  JSON.parse(readFileSync(new URL(`../../src/test/fixtures/${name}.json`, import.meta.url), 'utf8'))

/** Echte Antworten des Backends. */
export const fixtures = {
  events: fixture('events') as { id: number; name: string }[],
  championship50: fixture('evaluation-championship-50'),
  championship57: fixture('evaluation-championship-57'),
  premierDraft50: fixture('evaluation-premier-draft-50'),
}

export const json = (body: unknown, status = 200) => ({
  status,
  contentType: 'application/json',
  body: JSON.stringify(body),
})

type Answer = ReturnType<typeof json> | ((route: Route) => Promise<void>)

/** Beantwortet einen Endpunkt, z. B. `GET /api/events/5/evaluation`. Query-Parameter zählen nicht. */
export async function mockApi(page: Page, answers: Record<string, Answer>) {
  await page.route('**/api/**', async (route) => {
    const request = route.request()
    const key = `${request.method()} ${new URL(request.url()).pathname}`
    const answer = answers[key]
    if (!answer) throw new Error(`Keine Antwort vorgegeben für ${key}`)
    await (typeof answer === 'function' ? answer(route) : route.fulfill(answer))
  })
}

/** Antwort, die nie kommt: hält eine Seite im Ladezustand fest. */
export const pending = () => new Promise<void>(() => undefined)

/**
 * WCAG 2.2 A/AA ohne Verstöße, und die Seite lässt sich nicht seitlich scrollen (1.4.10). Mit `part`
 * prüft axe nur diesen Teil der Seite.
 */
export async function expectAccessible(page: Page, part = 'html') {
  const { violations } = await new AxeBuilder({ page })
    .include(part)
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'])
    .analyze()
  expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.html).join(' | ')}`)).toEqual([])
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  )
  expect(overflow).toBe(0)
}

/** Wörter, die mitten im Wort und ohne Trennstrich umbrechen. Überlange Wörter müssen das dürfen. */
export const brokenWords = (page: Page) =>
  page.getByRole('main').evaluate((main) => {
    const broken: string[] = []
    const texts = document.createTreeWalker(main, NodeFilter.SHOW_TEXT)
    while (texts.nextNode()) {
      const text = texts.currentNode
      for (const { 0: word, index } of (text.textContent ?? '').matchAll(/[^\s-]+/g)) {
        if (word.length > 20 || word.includes('\u00ad')) continue
        const range = document.createRange()
        range.setStart(text, index)
        range.setEnd(text, index + word.length)
        const lines = new Set([...range.getClientRects()].map(({ top }) => Math.round(top)))
        if (lines.size > 1) broken.push(word)
      }
    }
    return broken
  })

/** Lässt jeden Test scheitern, der Skriptfehler, CSP-Verstöße oder Requests nach außen auslöst. */
export const test = base.extend<{ guard: undefined }>({
  guard: [
    async ({ page, baseURL }, use) => {
      const problems: string[] = []
      page.on('pageerror', (error) => problems.push(error.message))
      page.on('console', (message) => {
        // Vorgegebene Fehler der API sind gewollt, fehlende eigene Dateien nicht.
        const isAnsweredFailure = message.location().url.includes('/api/')
        if (message.type() === 'error' && !isAnsweredFailure) problems.push(message.text())
      })
      page.on('request', (request) => {
        const url = request.url()
        if (!url.startsWith(baseURL ?? '') && !url.startsWith('data:')) problems.push(url)
      })
      await use(undefined)
      expect(problems).toEqual([])
    },
    { auto: true },
  ],
})

export { expect }
