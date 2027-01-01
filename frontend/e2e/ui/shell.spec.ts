import { expect, expectAccessible, fixtures, json, mockApi, test } from './support'

test.beforeEach(async ({ page }) => {
  await mockApi(page, { 'GET /api/events': json(fixtures.events) })
})

test('follows the browser language and remembers a change', async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('html')).toHaveAttribute('lang', 'de')
  await page.getByRole('button', { name: 'English' }).click()
  await expect(page.locator('html')).toHaveAttribute('lang', 'en')
  await page.reload()
  await expect(page.getByRole('button', { name: 'English' })).toHaveAttribute(
    'aria-pressed',
    'true',
  )
})

test('explains an unknown address', async ({ page }) => {
  await page.goto('/gibt-es-nicht')
  await expect(page).toHaveTitle('Seite nicht gefunden – Magic Arena EV')
  await expectAccessible(page)
  await page.getByRole('link', { name: 'Alle Events' }).click()
  await expect(page.getByRole('heading', { level: 1 })).toBeFocused()
})
