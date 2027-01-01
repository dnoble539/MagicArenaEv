import type { Page } from '@playwright/test'
import {
  brokenWords,
  expect,
  expectAccessible,
  fixtures,
  json,
  mockApi,
  pending,
  test,
} from './support'

const openWith = async (page: Page, answer: Parameters<typeof mockApi>[1][string]) => {
  await mockApi(page, {
    'GET /api/events': answer,
    'GET /api/events/2': json(fixtures.events.find(({ id }) => id === 2)),
    'GET /api/events/2/evaluation': json(fixtures.premierDraft50),
  })
  await page.goto('/')
}
const rowHeights = (page: Page) =>
  page.locator('tbody tr').evaluateAll((rows) => rows.map((row) => row.clientHeight))

test('lists the events', async ({ page }) => {
  await openWith(page, json(fixtures.events))
  await expect(page).toHaveTitle('Events – Magic Arena EV')
  await expect(page.getByRole('rowheader')).toHaveCount(5)
  await expect(page.getByRole('row', { name: /Premier Draft/ })).toContainText('1.500')
  await expectAccessible(page)
  expect(await brokenWords(page)).toEqual([])

  await page.getByRole('button', { name: 'EN English' }).click()
  await expect(page.getByRole('columnheader', { name: 'Entry fee' })).toBeVisible()
  await expectAccessible(page)
  expect(await brokenWords(page)).toEqual([])
})

test('opens an event from anywhere in its row', async ({ page }) => {
  await openWith(page, json(fixtures.events))
  const row = page.getByRole('row', { name: /Pioneer Event/ })
  const box = await row.boundingBox()
  if (!box) throw new Error('Die Zeile ist nicht sichtbar')
  await page.mouse.click(box.x + box.width - 12, box.y + 6)
  await expect(page).toHaveURL('/events/2')
  await expect(page.getByRole('heading', { level: 1 })).toBeFocused()
})

test('opens an event with the keyboard', async ({ page }) => {
  await openWith(page, json(fixtures.events))
  const link = page.getByRole('link', { name: 'Pioneer Event' })
  await link.focus()
  await expect(link).toHaveCSS('outline-style', 'solid')
  await page.keyboard.press('Enter')
  await expect(page).toHaveURL('/events/2')
})

test('shows placeholders in the size of the content while loading', async ({ page }) => {
  let answerNow = () => {}
  const wait = new Promise<void>((resolve) => {
    answerNow = resolve
  })
  const shortNames = fixtures.events.map((event) => ({ ...event, name: 'Draft' }))
  await openWith(page, async (route) => {
    await wait
    await route.fulfill(json(shortNames))
  })
  await expect(page.getByTestId('announcer')).toHaveText('Events werden geladen')
  await expectAccessible(page)
  const placeholders = await rowHeights(page)
  const headBefore = await page.locator('thead').boundingBox()

  answerNow()
  await expect(page.getByRole('rowheader')).toHaveCount(5)
  expect(placeholders).toEqual(await rowHeights(page))
  expect((await page.locator('thead').boundingBox())?.y).toBe(headBefore?.y)
})

test('invites to create the first event', async ({ page }) => {
  await openWith(page, json([]))
  await expect(page.getByRole('heading', { name: 'Noch kein Event angelegt' })).toBeVisible()
  await expectAccessible(page)
  await page.getByRole('link', { name: 'Event anlegen' }).click()
  await expect(page).toHaveURL('/events/new')
})

test('recovers from a failure', async ({ page }) => {
  let isBroken = true
  await openWith(page, async (route) => {
    await route.fulfill(isBroken ? json({}, 503) : json(fixtures.events))
  })
  await expect(page.getByText('Die Events konnten nicht geladen werden').first()).toBeVisible()
  await expectAccessible(page)
  isBroken = false
  await page.getByRole('button', { name: 'Erneut versuchen' }).click()
  await expect(page.getByRole('rowheader')).toHaveCount(5)
  await expect(page.getByRole('heading', { level: 1 })).toBeFocused()
})

test('keeps the failure in place while retrying', async ({ page }) => {
  let isFirst = true
  await openWith(page, async (route) => {
    if (!isFirst) return pending()
    isFirst = false
    await route.fulfill(json({}, 503))
  })
  const button = page.getByRole('button', { name: 'Erneut versuchen' })
  await button.click()
  await expect(button).toHaveAttribute('aria-disabled', 'true')
  await expect(button).toBeFocused()
  await expectAccessible(page)
})

for (const width of [320, 360, 1280]) {
  test(`does not cut off extreme values at ${String(width)} px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 })
    const extreme = {
      id: 99,
      name: 'W'.repeat(255),
      maxWins: 15,
      maxLosses: 7,
      entryFee: { amount: 999999999.99, currency: 'DOLLAR' },
      prizes: [],
    }
    await openWith(page, json([...fixtures.events, extreme]))
    const amount = page.getByText('999.999.999,99')
    await expect(amount).toBeVisible()
    await expectAccessible(page)

    await amount.scrollIntoViewIfNeeded()
    const cell = await amount.boundingBox()
    const table = await page.locator('.overflow-x-auto').boundingBox()
    if (!cell || !table) throw new Error('Die Tabelle ist nicht sichtbar')
    expect(cell.x).toBeGreaterThanOrEqual(table.x)
    expect(cell.x + cell.width).toBeLessThanOrEqual(table.x + table.width)
  })
}
