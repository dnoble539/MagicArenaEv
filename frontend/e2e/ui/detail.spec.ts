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

type Answer = Parameters<typeof mockApi>[1][string]

const championship = fixtures.events.find(({ id }) => id === 5)
const GREEN = 'rgb(21, 112, 60)'
const RED = 'rgb(179, 38, 30)'
const MUTED = 'rgb(82, 92, 117)'

const open = async (
  page: Page,
  answers: { event?: Answer; evaluation?: Answer; events?: Answer } = {},
) => {
  await mockApi(page, {
    'GET /api/events': answers.events ?? json(fixtures.events),
    'GET /api/events/5': answers.event ?? json(championship),
    'GET /api/events/5/evaluation': answers.evaluation ?? json(fixtures.championship50),
  })
  await page.goto('/events/5')
}
/** Beantwortet die Winrate 50 % sofort und jede andere wie angegeben. */
const afterFirst =
  (answer: Answer): Answer =>
  async (route) => {
    if (route.request().url().endsWith('=0.5')) {
      await route.fulfill(json(fixtures.championship50))
    } else if (typeof answer === 'function') {
      await answer(route)
    } else {
      await route.fulfill(answer)
    }
  }
const winRate = (page: Page) => page.getByRole('textbox', { name: 'Deine Winrate pro Spiel' })
const expectedValue = (page: Page) => page.getByRole('region', { name: 'Erwartungswert (EV)' })
const announcer = (page: Page) => page.getByTestId('announcer')
const changeWinRate = async (page: Page, text: string) => {
  await expect(expectedValue(page)).toBeVisible()
  await winRate(page).fill(text)
  await winRate(page).blur()
}

/** Die Balken des Graphen, ohne das Logo in der Kopfzeile. */
const bars = (page: Page) => page.getByRole('main').locator('rect')

/** Verteilung der Siegzahlen, wie sie das Backend berechnet. */
function distribution(p: number, maxWins: number, maxLosses: number): number[] {
  const probabilities: number[] = []
  let term = (1 - p) ** maxLosses
  for (let wins = 0; wins < maxWins; wins++) {
    probabilities.push(term)
    term *= (p * (wins + maxLosses)) / (wins + 1)
  }
  return [...probabilities, 1 - probabilities.reduce((sum, value) => sum + value, 0)]
}
const evaluation = (probabilities: number[], net: number) => ({
  eventId: 5,
  winProbability: 0.5,
  winCountProbabilities: probabilities.map((probability, wins) => ({
    wins,
    probability: Math.round(Math.max(probability, 0) * 1e6) / 1e6,
  })),
  expectedPrizeValue: { amount: 999999999.99, currency: 'GEMS' },
  entryFee: { amount: 999999999.99, currency: 'GEMS' },
  expectedNetWinnings: { amount: net, currency: 'GEMS' },
})

/** Paare von Beschriftungen im Graphen, deren Texte sich überdecken. */
const overlappingLabels = async (page: Page) => {
  // Vor der ersten Messung ist der Graph 0 px breit und hat kaum Beschriftungen.
  const plot = page.getByRole('main').locator('svg:has(rect)')
  await expect(plot).not.toHaveAttribute('width', '0')
  return page.evaluate(() => {
    const labels = [...document.querySelectorAll('[data-part]:not([data-part=column])')].map(
      (element) => {
        const range = document.createRange()
        range.selectNodeContents(element)
        return { text: element.textContent, box: range.getBoundingClientRect() }
      },
    )
    return labels.flatMap((a, index) =>
      labels
        .slice(index + 1)
        .filter(
          (b) =>
            a.box.left < b.box.right &&
            b.box.left < a.box.right &&
            // Die Zeilenhöhe ist größer als die Ziffern, ein paar Pixel Überlappung sieht man nicht.
            a.box.top + 3 < b.box.bottom &&
            b.box.top + 3 < a.box.bottom,
        )
        .map((b) => `${a.text} / ${b.text}`),
    )
  })
}

test.describe('with a result', () => {
  test('shows a loss in red, with sign and words', async ({ page }) => {
    await open(page)
    await expect(page).toHaveTitle('Limited Championship – Magic Arena EV')
    const amount = expectedValue(page).getByText('−3.306,21')
    await expect(amount).toHaveCSS('color', RED)
    await expect(expectedValue(page).getByText('im Schnitt ein Verlust')).toHaveCSS('color', RED)
    await expect(announcer(page)).toHaveText(
      /Erwartungswert bei 50\s% Winrate: −3\.306,21 Gems, im Schnitt ein Verlust/,
    )
    await expectAccessible(page)
    expect(await overlappingLabels(page)).toEqual([])
  })

  test('shows a gain in green after a change of the win rate', async ({ page }) => {
    await open(page, { evaluation: afterFirst(json(fixtures.championship57)) })
    await expect(expectedValue(page)).toBeVisible()
    await winRate(page).fill('57')
    await winRate(page).press('Enter')
    await expect(expectedValue(page).getByText('+338,36')).toHaveCSS('color', GREEN)
    await expect(winRate(page)).toBeFocused()
    await expect(page.getByRole('caption')).toContainText(/bei 57\s% Winrate/)
    await expectAccessible(page)
  })

  test('links a prize event to its own page', async ({ page }) => {
    await mockApi(page, {
      'GET /api/events': json(fixtures.events),
      'GET /api/events/5': json(championship),
      'GET /api/events/5/evaluation': json(fixtures.championship50),
      'GET /api/events/4': json(fixtures.events.find(({ id }) => id === 4)),
      'GET /api/events/4/evaluation': json(evaluation(distribution(0.5, 6, 2), 100)),
    })
    await page.goto('/events/5')
    const link = page.getByRole('link', { name: 'Limited Championship Day 2' })
    await expect(link).toBeVisible()
    expect(await brokenWords(page)).toEqual([])
    await page.getByRole('button', { name: 'EN English' }).click()
    await expect(page.getByRole('region', { name: 'Expected value (EV)' })).toBeVisible()
    await expectAccessible(page)
    expect(await brokenWords(page)).toEqual([])
    await link.click()
    await expect(page).toHaveURL('/events/4')
    const heading = page.getByRole('heading', { level: 1, name: 'Limited Championship Day 2' })
    await expect(heading).toBeFocused()
  })

  test('shows the value of a bar that is pointed at or tapped', async ({ page, isMobile }) => {
    await page.setViewportSize({ width: 360, height: 780 })
    await open(page)
    const values = page.locator('[data-part=value]')
    await expect(values).toHaveText([/25,0/, /3,5/])
    const column = page.locator('[data-part=column]').nth(4)
    await (isMobile ? column.tap() : column.hover())
    await expect(values).toHaveText([/25,0/, /7,8/, /3,5/])
    expect(await overlappingLabels(page)).toEqual([])
  })

  test('keeps the bars visible in the contrast mode of Windows', async ({ page }) => {
    await page.emulateMedia({ forcedColors: 'active' })
    await open(page)
    const bar = bars(page).first()
    const colors = await bar.evaluate((element) => {
      const probe = document.createElement('span')
      probe.style.color = 'CanvasText'
      document.body.append(probe)
      return [getComputedStyle(element).color, getComputedStyle(probe).color]
    })
    expect(colors[0]).toBe(colors[1])
    await expect(bar).toHaveAttribute('fill', 'currentColor')
  })
})

test.describe('while loading', () => {
  test('shows placeholders for the event', async ({ page }) => {
    await open(page, { event: pending, evaluation: pending })
    await expect(page.getByRole('heading', { level: 1, name: 'Event wird geladen' })).toBeVisible()
    await expect(announcer(page)).toHaveText('Event wird geladen')
    await expectAccessible(page)
  })

  test('shows the event and placeholders for the result', async ({ page }) => {
    await open(page, { evaluation: pending })
    await expect(
      page.getByRole('heading', { level: 1, name: 'Limited Championship' }),
    ).toBeVisible()
    await expect(announcer(page)).toHaveText('Ergebnis wird berechnet')
    await expect(winRate(page)).toBeEnabled()
    await expectAccessible(page)
  })

  test('mutes the old result while a new win rate is calculated', async ({ page }) => {
    await open(page, { evaluation: afterFirst(pending) })
    await expect(expectedValue(page)).toBeVisible()
    const before = await expectedValue(page).boundingBox()
    await changeWinRate(page, '57,5')
    await expect(page.getByRole('main').getByText('Wird berechnet …')).toBeVisible()
    expect(await expectedValue(page).boundingBox()).toEqual(before)
    await expect(expectedValue(page).getByText('−3.306,21')).toHaveCSS('color', MUTED)
    await expect(expectedValue(page)).toContainText(/bei 50\s% Winrate/)
    await expect(bars(page).first()).toHaveCSS('color', 'rgb(120, 130, 155)')
    await expectAccessible(page)
  })
})

test.describe('when something fails', () => {
  test('explains an unknown event', async ({ page }) => {
    await open(page, { event: json({}, 404), evaluation: json({}, 404) })
    await expect(page).toHaveTitle('Event nicht gefunden – Magic Arena EV')
    await expectAccessible(page)
    await page.getByRole('link', { name: 'Alle Events' }).click()
    await expect(page).toHaveURL('/')
  })

  test('recovers when the event could not be loaded', async ({ page }) => {
    let isBroken = true
    await open(page, {
      event: async (route) => route.fulfill(isBroken ? json({}, 503) : json(championship)),
    })
    await expect(page.getByRole('heading', { level: 1, name: 'Event #5' })).toBeVisible()
    await expectAccessible(page)
    isBroken = false
    await page.getByRole('button', { name: 'Erneut versuchen' }).click()
    await expect(
      page.getByRole('heading', { level: 1, name: 'Limited Championship' }),
    ).toBeFocused()
  })

  test('keeps the prizes when the first evaluation fails', async ({ page }) => {
    await open(page, { evaluation: json({}, 500) })
    await expect(page.getByRole('button', { name: 'Erneut versuchen' })).toBeVisible()
    await expect(page.getByRole('table', { name: 'Preise' })).toBeVisible()
    await expectAccessible(page)
  })

  test('keeps the old result when a new win rate fails', async ({ page }) => {
    await open(page, { evaluation: afterFirst(json({}, 500)) })
    await changeWinRate(page, '60')
    await expect(
      page.getByRole('main').getByText('Die neue Winrate konnte nicht berechnet werden'),
    ).toBeVisible()
    await expect(expectedValue(page)).toContainText(/bei 50\s% Winrate/)
    await expect(announcer(page)).toHaveText(/Du siehst weiter das Ergebnis für 50\s%/)
    await expectAccessible(page)
  })

  test('explains an invalid win rate at the field', async ({ page }) => {
    await open(page)
    await changeWinRate(page, '120')
    await expect(winRate(page)).toHaveAttribute('aria-invalid', 'true')
    await expect(winRate(page)).toHaveAccessibleDescription(/Zahl von 0 bis 100/)
    await expectAccessible(page)
  })

  test('names the currencies without an exchange rate', async ({ page }) => {
    await open(page, {
      event: json({
        ...championship,
        prizes: [{ type: 'CASH', wins: 7, amount: 300, currency: 'GOLD' }],
      }),
      evaluation: json({}, 422),
    })
    await expect(
      page.getByRole('main').getByText(/mindestens ein Preis in Gold\. Dafür gibt es keinen/),
    ).toBeVisible()
    await expect(winRate(page)).toBeHidden()
    await expect(bars(page)).toHaveCount(0)
    await expect(page.getByRole('table', { name: 'Preise' }).getByRole('columnheader')).toHaveText([
      'Siege',
      'Preise',
    ])
    await expectAccessible(page)
  })
})

test('confirms a new event once, not after a reload or going back', async ({ page }) => {
  await open(page)
  // So kommt man von der Anlegen-Seite: mit einem Vermerk im Verlaufseintrag.
  await page.evaluate(() => {
    history.replaceState({ ...(history.state as object), created: true }, '')
  })
  await page.reload()
  const note = page.getByText('Event gespeichert', { exact: true })
  await expect(note).toBeVisible()
  await expect(announcer(page)).toHaveText(/^Event gespeichert\. Erwartungswert bei/)
  await expectAccessible(page)

  await page.getByRole('link', { name: 'Alle Events' }).click()
  await expect(page).toHaveURL('/')
  await page.goBack()
  await expect(expectedValue(page)).toBeVisible()
  await expect(note).toBeHidden()

  await page.reload()
  await expect(expectedValue(page)).toBeVisible()
  await expect(note).toBeHidden()
})

test.describe('with extreme data', () => {
  const MAX = 999999999.99
  const longNames = [
    { ...fixtures.events[0], id: 4, name: 'W'.repeat(255) },
    { ...fixtures.events[0], id: 5, name: 'M'.repeat(255) },
  ]
  const extreme = {
    id: 5,
    name: 'M'.repeat(255),
    maxWins: 15,
    maxLosses: 7,
    entryFee: { amount: MAX, currency: 'GEMS' },
    prizes: [
      { type: 'CASH', wins: 15, amount: MAX, currency: 'GEMS' },
      { type: 'CASH', wins: 15, amount: MAX, currency: 'DOLLAR' },
      { type: 'EVENT_ENTRY', wins: 15, eventId: 4 },
    ],
  }

  for (const width of [320, 360, 1280]) {
    test(`fits into ${String(width)} px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 800 })
      await open(page, {
        event: json(extreme),
        events: json(longNames),
        evaluation: json(evaluation(distribution(0.5, 15, 7), -MAX)),
      })
      await expect(bars(page)).toHaveCount(16)
      const amount = expectedValue(page).getByText('−999.999.999,99').first()
      await expect(amount).toBeVisible()
      await expectAccessible(page)
      expect(await overlappingLabels(page)).toEqual([])
    })
  }

  for (const [maxWins, maxLosses] of [
    [1, 1],
    [4, 7],
    [7, 3],
    [9, 2],
    [10, 7],
    [15, 1],
    [15, 7],
  ] as const) {
    test(`has readable chart labels for ${String(maxWins)}/${String(maxLosses)}`, async ({
      page,
    }) => {
      for (const p of [0, 0.01, 0.3, 0.5, 0.65, 0.75, 0.9, 1]) {
        await page.unrouteAll()
        await open(page, {
          event: json({ ...championship, maxWins, maxLosses, prizes: [] }),
          evaluation: json(evaluation(distribution(p, maxWins, maxLosses), 0)),
        })
        await expect(page.locator('[data-part=column]')).toHaveCount(maxWins + 1)
        await expect(page.locator('[data-part=value]').last()).toBeVisible()
        expect(await overlappingLabels(page), `Winrate ${String(p)}`).toEqual([])
      }
    })
  }
})
