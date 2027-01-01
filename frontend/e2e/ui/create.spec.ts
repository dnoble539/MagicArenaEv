import type { Locator, Page, Route } from '@playwright/test'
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

const LIST = 'GET /api/events'
const SAVE = 'POST /api/events'
const [newEvent] = fixtures.events

/** Nimmt das Event entgegen und merkt sich, was gesendet wurde. */
function accept() {
  const bodies: unknown[] = []
  const answer = async (route: Route) => {
    bodies.push(route.request().postDataJSON())
    await route.fulfill(json(newEvent, 201))
  }
  return { bodies, answer }
}

async function open(page: Page, answers: Parameters<typeof mockApi>[1] = {}) {
  await mockApi(page, {
    [LIST]: json(fixtures.events),
    'GET /api/events/1': json(newEvent),
    'GET /api/events/1/evaluation': json(fixtures.premierDraft50),
    ...answers,
  })
  await page.goto('/events/new')
  await expect(page).toHaveTitle('Event anlegen – Magic Arena EV')
}

const atWins = (wins: number) => `bei ${wins} ${wins === 1 ? 'Sieg' : 'Siegen'}`
const textbox = (page: Page, name: string) => page.getByRole('textbox', { name, exact: true })
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
const combobox = (page: Page, name: string) => page.getByRole('combobox', { name, exact: true })
const amount = (page: Page, wins: number, index = 1) =>
  textbox(page, `Betrag, Preis ${index} ${atWins(wins)}`)
const addCash = (page: Page, wins: number) =>
  button(page, `Geldpreis ${atWins(wins)} hinzufügen`).click()
const addEntry = (page: Page, wins: number) =>
  button(page, `Event-Teilnahme ${atWins(wins)} hinzufügen`).click()
const actionBar = (page: Page) => page.locator('.action-bar')

async function choose(page: Page, select: Locator, option: string | RegExp) {
  await select.click()
  await page.getByRole('option', { name: option }).click()
  await expect(page.getByRole('listbox')).toHaveCount(0)
}

async function fillBasics(page: Page) {
  await textbox(page, 'Betrag der Startgebühr').fill('1500')
  await textbox(page, 'Name').fill('Quick Draft')
}

/** Das Beispiel aus dem Entwurf. */
async function fillLikeDesign(page: Page) {
  await fillBasics(page)
  const gems = { 0: '50', 1: '100', 3: '1000', 4: '1400', 5: '1600', 6: '1800', 7: '200' }
  for (const [wins, text] of Object.entries(gems)) {
    await addCash(page, Number(wins))
    await page.keyboard.type(text)
  }
  await choose(page, combobox(page, 'Währung, Preis 1 bei 7 Siegen'), 'Euro')
  await addEntry(page, 7)
  const entry = combobox(page, 'Event-Teilnahme, Preis 2 bei 7 Siegen')
  await expect(entry).toBeFocused()
  await choose(page, entry, /^Limited Championship Gems$/)
}

async function tabTo(page: Page, target: Locator) {
  for (let presses = 0; presses < 80; presses++) {
    await page.keyboard.press('Tab')
    if (await target.evaluate((element) => element === document.activeElement)) return
  }
  throw new Error('Mit Tab nicht erreichbar')
}

test.describe('states', () => {
  test('start', async ({ page }) => {
    await open(page)
    await expectAccessible(page)
    await button(page, 'EN English').click()
    await expect(page).toHaveTitle('Create event – Magic Arena EV')
    await expect(button(page, 'Add cash prize for 3 wins')).toBeVisible()
    await expectAccessible(page)
  })

  test('filled, with prizes in another currency', async ({ page }) => {
    await open(page)
    await fillLikeDesign(page)
    await expect(page.getByText('Preise in anderer Währung', { exact: true })).toBeVisible()
    await expect(page.getByTestId('announcer')).toHaveText(/mindestens ein Preis in Euro/)
    await expect(actionBar(page).getByText('Vielleicht nicht auswertbar')).toBeInViewport()
    await expectAccessible(page)
    expect(await brokenWords(page)).toEqual([])

    await button(page, 'EN English').click()
    await expect(textbox(page, 'Amount, prize 1 for 3 wins')).toHaveValue('1,000')
    await expectAccessible(page)
  })

  test('invalid input', async ({ page }) => {
    await open(page)
    await textbox(page, 'Max. Siege').fill('16')
    await addCash(page, 3)
    await addEntry(page, 3)
    await button(page, 'Event speichern').click()

    await expect(textbox(page, 'Max. Siege')).toBeFocused()
    await expect(page.getByTestId('announcer')).toHaveText('5 Angaben fehlen oder sind ungültig')
    const entry = combobox(page, 'Event-Teilnahme, Preis 2 bei 3 Siegen')
    await expect(entry).toHaveAttribute('aria-invalid', 'true')
    await expect(entry).toHaveAccessibleDescription('Wähle ein Event.')
    await expectAccessible(page)

    for (let error = 2; error <= 5; error++) await button(page, 'Zum nächsten Fehler').click()
    await expect(entry).toBeFocused()
    await expect(entry).toBeInViewport({ ratio: 1 })
  })

  test('saving', async ({ page }) => {
    let requests = 0
    await open(page, {
      [SAVE]: () => {
        requests++
        return pending()
      },
    })
    await fillBasics(page)
    await button(page, 'Event speichern').dblclick()
    await expect(button(page, 'Speichert …')).toHaveAttribute('aria-disabled', 'true')
    await expect(button(page, 'Speichert …')).toBeFocused()
    await expect(textbox(page, 'Name')).toBeEditable()
    await expectAccessible(page)
    expect(requests).toBe(1)
  })

  test('name already taken', async ({ page }) => {
    await open(page, { [SAVE]: json({ status: 409 }, 409) })
    await fillBasics(page)
    await button(page, 'Event speichern').click()
    await expect(textbox(page, 'Name')).toBeFocused()
    await expect(textbox(page, 'Name')).toHaveAccessibleDescription(
      'Ein Event mit diesem Namen gibt es schon.',
    )
    await expectAccessible(page)
  })

  test('rejected by the server', async ({ page }) => {
    const detail = 'prizes[0].amount: must be greater than 0'
    await open(page, { [SAVE]: json({ status: 400, errors: [detail] }, 400) })
    await fillBasics(page)
    await button(page, 'Event speichern').click()
    await expect(page.getByText(detail)).toBeVisible()
    await expectAccessible(page)
  })

  test('server unavailable', async ({ page }) => {
    await open(page, { [SAVE]: json({}, 503) })
    await fillLikeDesign(page)
    await button(page, 'Event speichern').click()
    await expect(actionBar(page).getByText('Das Event wurde nicht gespeichert')).toBeVisible()
    await expect(amount(page, 3)).toHaveValue('1.000')
    await expectAccessible(page)
  })

  test('fewer wins than prizes', async ({ page }) => {
    await open(page)
    await fillLikeDesign(page)
    await textbox(page, 'Max. Siege').fill('5')
    await expect(page.getByRole('main').getByText('Preise für 6 und 7 Siege')).toBeVisible()
    await expect(page.getByText('Preise in anderer Währung')).toHaveCount(0)
    await expectAccessible(page)
    await textbox(page, 'Max. Siege').fill('7')
    await expect(amount(page, 7)).toHaveValue('200')
  })

  test('events still loading', async ({ page }) => {
    await open(page, { [LIST]: pending })
    await expect(button(page, 'Event-Teilnahme bei 0 Siegen hinzufügen')).toHaveAttribute(
      'aria-disabled',
      'true',
    )
    await expectAccessible(page)
  })

  test('events not loaded', async ({ page }) => {
    await open(page, { [LIST]: json({}, 500) })
    await expect(page.getByTestId('announcer')).toHaveText('Events konnten nicht geladen werden')
    await expect(button(page, 'Erneut versuchen')).toBeVisible()
    await expectAccessible(page)
  })

  test('no events yet', async ({ page }) => {
    await open(page, { [LIST]: json([]) })
    await expect(page.getByText('Es gibt noch kein anderes Event.')).toBeVisible()
    await expect(page.getByRole('button', { name: /^Event-Teilnahme/ })).toHaveCount(0)
    await expectAccessible(page)
  })
})

test.describe('layout', () => {
  test('keeps related fields side by side', async ({ page }) => {
    await open(page)
    await addCash(page, 3)
    const pairs = [
      [textbox(page, 'Max. Siege'), textbox(page, 'Max. Niederlagen')],
      [textbox(page, 'Betrag der Startgebühr'), combobox(page, 'Währung der Startgebühr')],
      [amount(page, 3), combobox(page, 'Währung, Preis 1 bei 3 Siegen')],
      [amount(page, 3), button(page, 'Preis 1 bei 3 Siegen entfernen')],
    ] as const
    for (const [left, right] of pairs) {
      const [a, b] = [await left.boundingBox(), await right.boundingBox()]
      expect(a?.y).toBe(b?.y)
      expect((a?.x ?? 0) + (a?.width ?? 0)).toBeLessThan(b?.x ?? 0)
    }
  })

  test('has targets of at least 44 px', async ({ page }) => {
    await open(page)
    await addCash(page, 3)
    await addEntry(page, 3)
    await button(page, 'Event speichern').click()
    await expect(button(page, 'Zum nächsten Fehler')).toBeVisible()
    const tooSmall = () =>
      page
        .locator('a, button, input, [role=option]')
        .evaluateAll((elements) =>
          elements
            .filter((element) => element.getBoundingClientRect().height < 44)
            .map((element) => element.outerHTML),
        )
    expect(await tooSmall()).toEqual([])
    await combobox(page, 'Währung, Preis 1 bei 3 Siegen').click()
    await expect(page.getByRole('option')).toHaveCount(4)
    expect(await tooSmall()).toEqual([])
  })

  test('shows currencies in full and marks the active option', async ({ page }) => {
    await open(page)
    await addCash(page, 3)
    const currency = combobox(page, 'Währung, Preis 1 bei 3 Siegen')
    await choose(page, currency, 'Dollar')
    const isCut = await currency.evaluate((element) =>
      [...element.querySelectorAll('span:not(.sr-only)')].some(
        (e) => e.scrollWidth > e.clientWidth,
      ),
    )
    expect(isCut).toBe(false)

    await currency.click()
    const active = page.getByRole('option', { name: 'Dollar' })
    await expect(active).toHaveCSS('color', 'rgb(255, 255, 255)')
    await expect
      .poll(() => active.evaluate((e) => getComputedStyle(e, '::before').backgroundColor))
      .toBe('rgb(43, 74, 203)')
  })

  test('fits into 320 px, which equals 400 % zoom', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 })
    await open(page)
    await addCash(page, 3)
    await addEntry(page, 3)
    await button(page, 'Event speichern').click()
    await expect(button(page, 'Zum nächsten Fehler')).toBeVisible()
    await expectAccessible(page)
    expect(await brokenWords(page)).toEqual([])
    const currency = combobox(page, 'Währung, Preis 1 bei 3 Siegen')
    await expect(currency.getByText('Gems').last()).toHaveCSS('position', 'absolute')
    await expect(currency.locator('svg').first()).toBeVisible()
  })

  test('copes with event names of 255 characters', async ({ page }) => {
    const names = ['W'.repeat(255), 'Sehr langer Name '.repeat(15).trim()]
    const events = names.map((name, index) => ({ ...newEvent, id: index + 1, name }))
    await open(page, { [LIST]: json(events) })
    await textbox(page, 'Name').fill('W'.repeat(255))
    await addEntry(page, 0)
    const select = combobox(page, 'Event-Teilnahme, Preis 1 bei 0 Siegen')
    await select.click()
    const options = page.getByRole('option')
    await expect(options).toHaveCount(2)
    for (const option of await options.all()) {
      const isCut = await option.evaluate((element) =>
        [element, ...element.querySelectorAll('span:not(.sr-only)')].some(
          (e) => e.scrollWidth > e.clientWidth + 1,
        ),
      )
      expect(isCut).toBe(false)
    }
    // Die offene Liste blendet den Rest der Seite aus, der Fokus muss deshalb in ihr bleiben.
    await expectAccessible(page, '[role=listbox]')
    for (const key of ['Tab', 'Shift+Tab']) {
      await page.keyboard.press(key)
      await expect(page.locator('[role=listbox] :focus')).toHaveCount(1)
    }
    await options.first().click()
    await expect(page.getByRole('listbox')).toHaveCount(0)
    expect((await select.boundingBox())?.height).toBe(48)
    await expectAccessible(page)
  })

  test('copes with 15 wins and several prizes, and never covers the focus', async ({ page }) => {
    test.slow()
    await open(page)
    await textbox(page, 'Max. Siege').fill('15')
    for (const wins of [0, 7, 14, 15]) {
      for (const text of ['10', '20', '30']) {
        await addCash(page, wins)
        await page.keyboard.type(text)
      }
      await addEntry(page, wins)
    }
    await expect(page.getByRole('group', { name: '15 Siege' })).toBeVisible()
    await expectAccessible(page)

    await textbox(page, 'Max. Siege').focus()
    const save = button(page, 'Event speichern')
    while (!(await save.evaluate((element) => element === document.activeElement))) {
      const covered = await page.evaluate(() => {
        const bar = document.querySelector('.action-bar')
        const focused = document.activeElement
        if (!bar || !focused || bar.contains(focused)) return undefined
        return focused.getBoundingClientRect().bottom > bar.getBoundingClientRect().top
          ? focused.outerHTML
          : undefined
      })
      expect(covered).toBeUndefined()
      await page.keyboard.press('Tab')
    }
  })

  test('does not stick in a low window, e.g. at 400 % zoom', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 300 })
    await open(page)
    await expect(actionBar(page)).not.toBeInViewport()
    await expectAccessible(page)
  })
})

test('creates an event with the keyboard only', async ({ page }) => {
  const { bodies, answer } = accept()
  await open(page, { [SAVE]: answer })
  const { keyboard } = page

  await tabTo(page, textbox(page, 'Max. Siege'))
  await keyboard.type('3')
  await keyboard.press('Tab')
  await keyboard.type('2')
  await keyboard.press('Tab')
  await keyboard.type('500')
  await keyboard.press('Tab')
  await expect(combobox(page, 'Währung der Startgebühr')).toBeFocused()
  await keyboard.press('Enter')
  await expect(page.getByRole('option', { name: 'Gems' })).toBeFocused()
  await keyboard.press('ArrowDown')
  await expect(page.getByRole('option', { name: 'Gold' })).toBeFocused()
  await keyboard.press('Enter')
  await expect(combobox(page, 'Währung der Startgebühr')).toBeFocused()
  await keyboard.press('Tab')
  await keyboard.type('Tastatur-Event')

  await keyboard.press('Tab')
  await keyboard.press('Enter')
  await expect(amount(page, 0)).toBeFocused()
  for (const wins of [0, 1, 2, 3]) {
    await expect(amount(page, wins)).toBeFocused()
    await keyboard.type(`${wins + 1}0`)
    await keyboard.press('Enter')
  }
  await expect(amount(page, 3)).toBeFocused()

  await tabTo(page, button(page, 'Event-Teilnahme bei 3 Siegen hinzufügen'))
  await keyboard.press('Enter')
  const entry = combobox(page, 'Event-Teilnahme, Preis 2 bei 3 Siegen')
  await expect(entry).toBeFocused()
  await keyboard.press('Enter')
  await expect(page.getByRole('option').first()).toBeFocused()
  await keyboard.type('pi')
  await expect(page.getByRole('option', { name: /Pioneer Event/ })).toBeFocused()
  await keyboard.press('Enter')
  await expect(entry).toBeFocused()
  await expect(entry).toContainText('Pioneer Event')

  await tabTo(page, button(page, 'Event speichern'))
  await keyboard.press('Enter')
  await expect(page).toHaveURL(/\/events\/1$/)
  const cash = (wins: number) => ({
    type: 'CASH',
    wins,
    amount: (wins + 1) * 10,
    currency: 'GOLD',
  })
  expect(bodies).toEqual([
    {
      name: 'Tastatur-Event',
      maxWins: 3,
      maxLosses: 2,
      entryFee: { amount: 500, currency: 'GOLD' },
      prizes: [cash(0), cash(1), cash(2), cash(3), { type: 'EVENT_ENTRY', wins: 3, eventId: 2 }],
    },
  ])
})

test('does not lose a click when an error moves the page', async ({ page }) => {
  await open(page)
  await addCash(page, 2)
  await page.keyboard.type('0')
  // Das Verlassen des Felds blendet darunter einen Fehlertext ein.
  await addCash(page, 3)
  await expect(amount(page, 3)).toBeFocused()
  await expect(amount(page, 2)).toHaveAccessibleDescription('Gib einen Betrag größer als 0 ein.')
})

test.describe('leaving with changes', () => {
  test('asks in a dialog and returns the focus', async ({ page }) => {
    await open(page)
    await textbox(page, 'Name').fill('Quick Draft')
    await page.getByRole('link', { name: 'Abbrechen' }).click()
    const dialog = page.getByRole('alertdialog', { name: 'Eingaben verwerfen?' })
    await expect(dialog).toHaveAccessibleDescription('Das Event ist noch nicht gespeichert.')
    await expect(button(page, 'Weiter bearbeiten')).toBeFocused()
    await expectAccessible(page)
    await page.keyboard.press('Escape')
    await expect(dialog).toHaveCount(0)
    await expect(page.getByRole('link', { name: 'Abbrechen' })).toBeFocused()
    await expect(textbox(page, 'Name')).toHaveValue('Quick Draft')
  })

  test('asks on browser back and keeps the address when staying', async ({ page }) => {
    await open(page)
    await page.getByRole('link', { name: 'Alle Events' }).click()
    await expect(page).toHaveURL(/\/$/)
    await page.goBack()
    await textbox(page, 'Name').fill('Quick Draft')
    await page.goForward()
    await button(page, 'Weiter bearbeiten').click()
    await expect(page.getByRole('alertdialog')).toHaveCount(0)
    await expect(page).toHaveURL(/\/events\/new$/)
    await expect(textbox(page, 'Name')).toHaveValue('Quick Draft')
  })

  test('moves on to the heading of the next page after discarding', async ({ page }) => {
    await open(page)
    await textbox(page, 'Name').fill('Quick Draft')
    await page.getByRole('link', { name: 'Magic Arena EV' }).click()
    await button(page, 'Verwerfen').click()
    await expect(page).toHaveURL(/\/$/)
    await expect(page.getByRole('alertdialog')).toHaveCount(0)
    await expect(page.getByRole('heading', { level: 1 })).toBeFocused()
  })

  test('lets the browser ask before closing the tab', async ({ page }) => {
    await open(page)
    await textbox(page, 'Name').fill('Quick Draft')
    const asked = page.waitForEvent('dialog')
    await page.close({ runBeforeUnload: true })
    const dialog = await asked
    expect(dialog.type()).toBe('beforeunload')
    await dialog.accept()
  })
})
