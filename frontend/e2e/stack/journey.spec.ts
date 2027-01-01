import type { APIRequestContext, Page } from '@playwright/test'
import { expect, test } from './support'

const SEEDED_EVENTS = [
  'Limited Championship',
  'Limited Championship Day 2',
  'Pioneer Event',
  'Premier Draft',
  'Secrets of Strixhaven Arena Direct',
]

interface Evaluation {
  winCountProbabilities: { wins: number; probability: number }[]
  expectedPrizeValue: { amount: number }
  expectedNetWinnings: { amount: number }
}

const german = (options: Intl.NumberFormatOptions) => new Intl.NumberFormat('de-DE', options)
const percent = german({ style: 'percent', minimumFractionDigits: 1, maximumFractionDigits: 1 })
const amount = (value: number) =>
  german({ minimumFractionDigits: Number.isInteger(value) ? 0 : 2 }).format(Math.abs(value))

async function fillEvent(page: Page, name: string) {
  await page.getByRole('textbox', { name: 'Max. Siege' }).fill('7')
  await page.getByRole('textbox', { name: 'Max. Niederlagen' }).fill('3')
  await page.getByRole('textbox', { name: 'Betrag der Startgebühr' }).fill('1.500')
  await page.getByRole('textbox', { name: 'Name', exact: true }).fill(name)
}

/** Vergleicht EV, Preiswert und jede Zeile der Tabelle mit der Antwort des Backends. */
async function expectEvaluation(
  page: Page,
  request: APIRequestContext,
  eventId: string,
  winRate: number,
) {
  const response = await request.get(
    `/api/events/${eventId}/evaluation?winProbability=${winRate / 100}`,
  )
  const evaluation = (await response.json()) as Evaluation
  const main = page.getByRole('main')

  await expect(main.getByText(`bei ${winRate} % Winrate`).first()).toBeVisible()
  const sign = evaluation.expectedNetWinnings.amount < 0 ? '−' : '+'
  await expect(main).toContainText(sign + amount(evaluation.expectedNetWinnings.amount))
  await expect(main).toContainText(amount(evaluation.expectedPrizeValue.amount))
  for (const { wins, probability } of evaluation.winCountProbabilities) {
    const row = page
      .getByRole('row')
      .filter({ has: page.getByRole('rowheader', { name: String(wins), exact: true }) })
    await expect(row).toContainText(percent.format(probability))
  }
}

test('creates an event, evaluates it and finds it again', async ({ page, request }) => {
  const name = `Testevent ${Date.now()}`
  const eventLinks = page.getByRole('table').getByRole('link')
  let eventId = ''

  await test.step('overview lists the seeded events alphabetically', async () => {
    await page.goto('/')
    await expect
      .poll(async () => {
        const names = (await eventLinks.allInnerTexts()).map((text) => text.trim())
        return names.filter((listed) => SEEDED_EVENTS.includes(listed))
      })
      .toEqual(SEEDED_EVENTS)
  })

  await test.step('create an event with a cash prize and a prize event', async () => {
    await page.getByRole('link', { name: 'Event anlegen' }).click()
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Event anlegen')
    await fillEvent(page, name)
    await page.getByRole('button', { name: 'Geldpreis bei 3 Siegen hinzufügen' }).click()
    await page.getByRole('textbox', { name: 'Betrag, Preis 1 bei 3 Siegen' }).fill('1.000')
    await page.getByRole('button', { name: 'Event-Teilnahme bei 7 Siegen hinzufügen' }).click()
    await page.getByRole('combobox', { name: 'Event-Teilnahme, Preis 1 bei 7 Siegen' }).click()
    await page.getByRole('option', { name: 'Pioneer Event' }).click()
    await page.getByRole('button', { name: 'Event speichern' }).click()
  })

  await test.step('detail page confirms and shows the evaluation for 50 %', async () => {
    await expect(page).toHaveURL(/\/events\/\d+$/)
    eventId = new URL(page.url()).pathname.replace('/events/', '')
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(name)
    await expect(page.getByRole('main').getByText('Event gespeichert')).toBeVisible()
    await expectEvaluation(page, request, eventId, 50)
  })

  await test.step('leaving the changed win rate field evaluates again', async () => {
    const winRate = page.getByRole('textbox', { name: 'Deine Winrate pro Spiel' })
    await winRate.fill('57')
    await winRate.blur()
    await expectEvaluation(page, request, eventId, 57)
  })

  await test.step('overview lists the new event', async () => {
    await page.getByRole('link', { name: 'Alle Events' }).click()
    await expect(eventLinks.filter({ hasText: name })).toBeVisible()
  })

  await test.step('the same name again is a conflict at the name field', async () => {
    await page.getByRole('link', { name: 'Event anlegen' }).click()
    await fillEvent(page, name)
    await page.getByRole('button', { name: 'Event speichern' }).click()
    const nameField = page.getByRole('textbox', { name: 'Name', exact: true })
    await expect(nameField).toBeFocused()
    await expect(nameField).toHaveAttribute('aria-invalid', 'true')
    await expect(nameField).toHaveAccessibleDescription(/Ein Event mit diesem Namen gibt es schon/)
  })
})
