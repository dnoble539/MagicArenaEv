import { screen, waitFor, within } from '@testing-library/dom'
import { flushPromises } from '@vue/test-utils'
import { delay, http, HttpResponse } from 'msw'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { Locale } from '@/domain/locale'
import events from '@/test/fixtures/events.json'
import { renderApp } from '@/test/render'
import { server } from '@/test/server'

const SAVE = 'Event speichern'

/** Nimmt gesendete Events entgegen und merkt sich deren Inhalt. */
function acceptPosts(answer: () => Response | Promise<Response> = created) {
  const bodies: unknown[] = []
  server.use(
    http.post('/api/events', async ({ request }) => {
      bodies.push(await request.json())
      return answer()
    }),
  )
  return bodies
}
const created = () => HttpResponse.json({ ...events[0], id: 42 }, { status: 201 })

/** Sichtbarer Text auf der Seite, ohne die Ansagen für Screenreader. */
const shown = (text: string | RegExp) => within(screen.getByRole('main')).queryByText(text)

const atWins = (wins: number) => `bei ${wins} ${wins === 1 ? 'Sieg' : 'Siegen'}`
const field = (name: string) => screen.getByRole('textbox', { name })
const button = (name: string | RegExp) => screen.getByRole('button', { name })
const select = (name: string) => screen.getByRole('combobox', { name })
const amount = (wins: number, index = 1) => field(`Betrag, Preis ${index} ${atWins(wins)}`)
const eventSelect = (wins: number, index = 1) =>
  select(`Event-Teilnahme, Preis ${index} ${atWins(wins)}`)
const addCash = (wins: number) => button(`Geldpreis ${atWins(wins)} hinzufügen`)
const addEntry = (wins: number) => button(`Event-Teilnahme ${atWins(wins)} hinzufügen`)
const rows = () => screen.getAllByRole('group', { name: /^\d+ Siege?$/ })

const listClosed = () =>
  waitFor(() => {
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument()
  })

async function open(locale: Locale = 'de') {
  const app = await renderApp('/events/new', locale)
  const type = async (element: HTMLElement, text: string) => {
    await app.user.clear(element)
    if (text) await app.user.type(element, text)
  }
  const choose = async (trigger: HTMLElement, option: string | RegExp) => {
    trigger.focus()
    await app.user.keyboard('{Enter}')
    ;(await screen.findByRole('option', { name: option })).focus()
    await app.user.keyboard('{Enter}')
    await listClosed()
  }
  const fillBasics = async () => {
    await type(field('Betrag der Startgebühr'), '1500')
    await type(field('Name'), 'Quick Draft')
  }
  return { ...app, type, choose, fillBasics }
}

beforeEach(() => {
  server.use(
    http.get('/api/events', () => HttpResponse.json(events)),
    http.get('/api/events/:id', () => HttpResponse.json(events[0])),
    http.get('/api/events/:id/evaluation', () => delay('infinite')),
  )
})

describe('basics', () => {
  it('asks for wins and losses first and is filled with the most common values', async () => {
    await open()
    expect(document.title).toBe('Event anlegen – Magic Arena EV')
    expect(screen.getAllByRole('textbox')).toEqual([
      field('Max. Siege'),
      field('Max. Niederlagen'),
      field('Betrag der Startgebühr'),
      field('Name'),
    ])
    expect(field('Max. Siege')).toHaveValue('7')
    expect(field('Max. Siege')).toHaveAccessibleDescription('1 bis 15')
    expect(field('Max. Niederlagen')).toHaveValue('3')
    expect(field('Max. Niederlagen')).toHaveAccessibleDescription('1 bis 7')
    expect(select('Währung der Startgebühr')).toHaveTextContent('Gems')
    expect(screen.getByRole('group', { name: 'Startgebühr' })).toContainElement(
      field('Betrag der Startgebühr'),
    )
  })

  it('checks a field when it is left, not while typing', async () => {
    const { user, type } = await open()
    await type(field('Max. Siege'), '20')
    expect(field('Max. Siege')).not.toBeInvalid()
    await user.tab()
    expect(field('Max. Siege')).toBeInvalid()
    await waitFor(() => {
      expect(screen.getByTestId('announcer')).toHaveTextContent('Ganze Zahl von 1 bis 15')
    })
    expect(field('Max. Siege')).toHaveAccessibleDescription('Ganze Zahl von 1 bis 15')
    await type(field('Max. Siege'), '2')
    expect(field('Max. Siege')).not.toBeInvalid()
    expect(field('Max. Siege')).toHaveAccessibleDescription('1 bis 15')
  })

  it('does not complain about an untouched amount when only the currency is chosen', async () => {
    const { user, choose } = await open()
    await choose(select('Währung der Startgebühr'), 'Gold')
    await user.tab()
    expect(select('Währung der Startgebühr')).toHaveTextContent('Gold')
    expect(field('Betrag der Startgebühr')).not.toBeInvalid()
  })

  it('formats an amount when the field is left and keeps it when the language changes', async () => {
    const { user, type } = await open()
    await type(field('Betrag der Startgebühr'), '1500')
    await user.tab()
    expect(field('Betrag der Startgebühr')).toHaveValue('1.500')
    await user.click(button(/English/))
    expect(field('Entry fee amount')).toHaveValue('1,500')
  })
})

describe('prize rows', () => {
  it('has one group per win count, named by its heading', async () => {
    const { type } = await open()
    expect(rows()).toHaveLength(8)
    expect(screen.getByRole('heading', { level: 3, name: '1 Sieg' })).toBeVisible()
    await type(field('Max. Siege'), '3')
    expect(rows()).toHaveLength(4)
    await type(field('Max. Siege'), '')
    expect(rows()).toHaveLength(4)
  })

  it('moves the focus to a new prize and back to the button after removing it', async () => {
    const { user } = await open()
    await user.click(addCash(3))
    expect(amount(3)).toHaveFocus()
    await user.click(addEntry(3))
    expect(eventSelect(3, 2)).toHaveFocus()
    await user.click(button('Preis 1 bei 3 Siegen entfernen'))
    expect(addCash(3)).toHaveFocus()
    expect(screen.queryByRole('textbox', { name: /^Betrag, Preis/ })).not.toBeInTheDocument()
    expect(eventSelect(3, 1)).toBeVisible()
  })

  it('offers the existing events in alphabetical order', async () => {
    const { user, choose } = await open()
    await user.click(addEntry(7))
    expect(eventSelect(7)).toHaveTextContent('Event wählen')
    eventSelect(7).focus()
    await user.keyboard('{Enter}')
    const options = (await screen.findAllByRole('option')).map((option) => option.textContent)
    expect(options.map((text) => text.replace(/\s*Gems$/, ''))).toEqual([
      'Limited Championship',
      'Limited Championship Day 2',
      'Pioneer Event',
      'Premier Draft',
      'Secrets of Strixhaven Arena Direct',
    ])
    await user.keyboard('{Escape}')
    await listClosed()
    await choose(eventSelect(7), /Pioneer Event/)
    expect(eventSelect(7)).toHaveTextContent('Pioneer Event')
  })

  it('gives a new cash prize the currency chosen last', async () => {
    const { user, choose } = await open()
    await user.click(addCash(0))
    await choose(select('Währung, Preis 1 bei 0 Siegen'), 'Euro')
    await user.click(addCash(1))
    expect(select('Währung, Preis 1 bei 1 Sieg')).toHaveTextContent('Euro')
  })

  it('jumps with Enter to the next win count and creates a cash prize there if needed', async () => {
    const { user, type } = await open()
    await type(field('Max. Siege'), '2')
    await user.click(addCash(0))
    await user.click(addEntry(1))
    await type(amount(0), '50')
    await user.keyboard('{Enter}')
    expect(amount(1, 2)).toHaveFocus()
    await user.keyboard('100{Enter}')
    expect(amount(2)).toHaveFocus()
    await user.keyboard('200{Enter}')
    expect(amount(2)).toHaveFocus()
    expect(rows()).toHaveLength(3)
    expect(within(rows()[2] as HTMLElement).getAllByRole('textbox')).toHaveLength(1)

    await user.click(amount(0))
    await user.keyboard('{Enter}')
    expect(amount(1, 2)).toHaveFocus()
    expect(within(rows()[1] as HTMLElement).getAllByRole('textbox')).toHaveLength(1)
  })

  it('keeps prizes of hidden rows, says so and does not send them', async () => {
    const bodies = acceptPosts()
    const { user, type, fillBasics } = await open()
    await fillBasics()
    await user.click(addCash(6))
    await user.click(addCash(7))
    await type(amount(7), '2200')
    await type(field('Max. Siege'), '5')
    expect(shown('Preise für 6 und 7 Siege sind ausgeblendet')).toBeVisible()
    expect(shown('Preise ausgeblendet')).toBeVisible()
    await user.tab()
    await waitFor(
      () => {
        expect(screen.getByTestId('announcer')).toHaveTextContent(
          'Preise für 6 und 7 Siege sind ausgeblendet',
        )
      },
      { timeout: 3000 },
    )

    await type(field('Max. Siege'), '7')
    expect(amount(7)).toHaveValue('2.200')
    expect(shown(/ausgeblendet$/)).not.toBeInTheDocument()

    await type(field('Max. Siege'), '5')
    await user.click(button(SAVE))
    await waitFor(() => {
      expect(bodies).toMatchObject([{ maxWins: 5, prizes: [] }])
    })
  })

  it('warns about other currencies without blocking', async () => {
    const { user, choose } = await open()
    await user.click(addCash(1))
    expect(shown('Preise in anderer Währung')).not.toBeInTheDocument()
    await choose(select('Währung, Preis 1 bei 1 Sieg'), 'Dollar')
    expect(shown('Preise in anderer Währung')).toBeVisible()
    // Neben dem Speichern-Button, denn der Hinweis selbst kann außerhalb des Fensters stehen.
    expect(shown('Vielleicht nicht auswertbar')).toBeVisible()
    expect(shown(/Startgebühr ist in Gems, mindestens ein Preis in Dollar/)).toBeVisible()
  })

  it('warns when the entry fee of a prize event is in another currency', async () => {
    const { user, choose } = await open()
    await choose(select('Währung der Startgebühr'), 'Gold')
    await user.click(addEntry(7))
    await choose(eventSelect(7), /Pioneer Event/)
    expect(shown(/Startgebühr ist in Gold, mindestens ein Preis in Gems/)).toBeVisible()
  })
})

describe('events for the selection', () => {
  it('cannot be chosen before they are loaded', async () => {
    server.use(http.get('/api/events', () => delay('infinite')))
    const { user } = await open()
    expect(addEntry(0)).toHaveAttribute('aria-disabled', 'true')
    await user.click(addEntry(0))
    expect(screen.getAllByRole('combobox')).toHaveLength(1)
    await user.click(addCash(0))
    expect(amount(0)).toHaveFocus()
  })

  it('can be loaded again after a failure while cash prizes stay usable', async () => {
    server.use(http.get('/api/events', () => HttpResponse.error(), { once: true }))
    const { user } = await open()
    expect(shown('Events konnten nicht geladen werden')).toBeVisible()
    await user.click(addCash(0))
    expect(amount(0)).toHaveFocus()
    await user.keyboard('5')

    await user.click(button('Erneut versuchen'))
    await waitFor(() => {
      expect(shown('Events konnten nicht geladen werden')).not.toBeInTheDocument()
    })
    await waitFor(() => {
      expect(screen.getByTestId('announcer')).toHaveTextContent('5 Events geladen')
    })
    expect(screen.getByRole('heading', { level: 1 })).toHaveFocus()
    await user.click(addEntry(0))
    expect(eventSelect(0, 2)).toHaveFocus()
  })

  it('are explained if there are none', async () => {
    server.use(http.get('/api/events', () => HttpResponse.json([])))
    await open()
    expect(shown(/Es gibt noch kein anderes Event/)).toBeVisible()
    expect(screen.queryByRole('button', { name: /^Event-Teilnahme/ })).not.toBeInTheDocument()
  })
})

describe('saving', () => {
  it('sends the event and opens its page without asking', async () => {
    const bodies = acceptPosts()
    const { user, type, choose, fillBasics, router } = await open()
    const push = vi.spyOn(router, 'push')
    await fillBasics()
    await type(field('Name'), '  Quick Draft ')
    await user.click(addCash(0))
    await type(amount(0), '1.000')
    await user.click(addCash(7))
    await type(amount(7), '2,5')
    await choose(select('Währung, Preis 1 bei 7 Siegen'), 'Euro')
    await user.click(addEntry(7))
    await choose(eventSelect(7, 2), /Day 2/)
    await user.click(button(SAVE))

    await waitFor(() => {
      expect(router.currentRoute.value.path).toBe('/events/42')
    })
    expect(push).toHaveBeenCalledWith({
      name: 'detail',
      params: { id: 42 },
      state: { created: true },
    })
    expect(bodies).toEqual([
      {
        name: 'Quick Draft',
        maxWins: 7,
        maxLosses: 3,
        entryFee: { amount: 1500, currency: 'GEMS' },
        prizes: [
          { type: 'CASH', wins: 0, amount: 1000, currency: 'GEMS' },
          { type: 'CASH', wins: 7, amount: 2.5, currency: 'EURO' },
          { type: 'EVENT_ENTRY', wins: 7, eventId: 4 },
        ],
      },
    ])
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
  })

  it('sends nothing while something is invalid, but shows every error', async () => {
    const bodies = acceptPosts()
    const { user, type } = await open()
    await type(field('Max. Niederlagen'), '9')
    await user.click(addCash(2))
    await user.click(addEntry(2))
    await user.click(button(SAVE))
    await flushPromises()

    expect(bodies).toEqual([])
    expect(field('Max. Niederlagen')).toHaveFocus()
    expect(field('Betrag der Startgebühr')).toHaveAccessibleDescription(
      'Gib einen Betrag ab 0 ein.',
    )
    expect(field('Name')).toHaveAccessibleDescription('Gib einen Namen ein.')
    expect(amount(2)).toHaveAccessibleDescription('Gib einen Betrag größer als 0 ein.')
    expect(eventSelect(2, 2)).toHaveAccessibleDescription('Wähle ein Event.')
    expect(eventSelect(2, 2)).toBeInvalid()
    expect(shown('5 Angaben fehlen oder sind ungültig')).toBeVisible()
    await waitFor(() => {
      expect(screen.getByTestId('announcer')).toHaveTextContent(
        '5 Angaben fehlen oder sind ungültig',
      )
    })
  })

  it('leads from error to error and counts down', async () => {
    const { user, type } = await open()
    await user.click(addCash(2))
    await user.click(button(SAVE))
    await flushPromises()
    expect(field('Betrag der Startgebühr')).toHaveFocus()
    await user.click(button('Zum nächsten Fehler'))
    expect(field('Name')).toHaveFocus()
    await user.click(button('Zum nächsten Fehler'))
    expect(amount(2)).toHaveFocus()
    await user.click(button('Zum nächsten Fehler'))
    expect(field('Betrag der Startgebühr')).toHaveFocus()

    await type(field('Betrag der Startgebühr'), '0')
    expect(shown('2 Angaben fehlen oder sind ungültig')).toBeVisible()
    await user.click(button('Zum nächsten Fehler'))
    await type(field('Name'), 'Quick Draft')
    expect(shown('1 Angabe fehlt oder ist ungültig')).toBeVisible()
    await type(amount(2), '5')
    expect(screen.queryByRole('button', { name: 'Zum nächsten Fehler' })).not.toBeInTheDocument()
  })

  it('never saves with Enter in a text field', async () => {
    const bodies = acceptPosts()
    const { user, fillBasics } = await open()
    await fillBasics()
    await user.click(addCash(7))
    await user.keyboard('5')
    for (const input of screen.getAllByRole('textbox')) {
      await user.click(input)
      await user.keyboard('{Enter}')
    }
    await flushPromises()
    expect(bodies).toEqual([])
    expect(shown(/Angabe/)).not.toBeInTheDocument()
  })

  it('sends only one request on a double click and leaves the fields usable', async () => {
    const bodies = acceptPosts(async () => {
      await delay(50)
      return created()
    })
    const { user, fillBasics, router } = await open()
    await fillBasics()
    await user.dblClick(button(SAVE))
    const saving = button('Speichert …')
    expect(saving).toHaveAttribute('aria-disabled', 'true')
    expect(saving).toBeEnabled()
    expect(saving).toHaveFocus()
    expect(field('Name')).toBeEnabled()
    await waitFor(() => {
      expect(router.currentRoute.value.name).toBe('detail')
    })
    expect(bodies).toHaveLength(1)
  })

  it('shows a taken name at its field until the name changes', async () => {
    acceptPosts(() => HttpResponse.json({ status: 409, detail: 'exists' }, { status: 409 }))
    const { user, fillBasics } = await open()
    await fillBasics()
    await user.click(button(SAVE))
    await waitFor(() => {
      expect(field('Name')).toHaveFocus()
    })
    expect(field('Name')).toBeInvalid()
    expect(field('Name')).toHaveAccessibleDescription('Ein Event mit diesem Namen gibt es schon.')
    expect(shown('Das Event wurde nicht gespeichert')).not.toBeInTheDocument()
    await user.keyboard('{End} 2')
    expect(field('Name')).not.toBeInvalid()
  })

  it('says that a name is taken even if it was changed while saving', async () => {
    let reject = () => {}
    const bodies = acceptPosts(
      () =>
        new Promise((resolve) => {
          reject = () => {
            resolve(HttpResponse.json({ status: 409 }, { status: 409 }))
          }
        }),
    )
    const { user, fillBasics } = await open()
    await fillBasics()
    await user.click(button(SAVE))
    await user.type(field('Name'), ' 2')
    await waitFor(() => {
      expect(bodies).toHaveLength(1)
    })
    reject()
    await waitFor(() => {
      expect(shown('Das Event wurde nicht gespeichert')).toBeVisible()
    })
    expect(shown(/Ein Event mit diesem Namen gibt es schon/)).toBeVisible()
    expect(field('Name')).not.toBeInvalid()
  })

  it('does not bring back an old failure after an attempt with invalid input', async () => {
    acceptPosts(() => new HttpResponse(null, { status: 503 }))
    const { user, type, fillBasics } = await open()
    await fillBasics()
    await user.click(button(SAVE))
    await waitFor(() => {
      expect(shown('Das Event wurde nicht gespeichert')).toBeVisible()
    })
    await type(field('Name'), '')
    await user.click(button(SAVE))
    await type(field('Name'), 'Quick Draft')
    expect(shown('Das Event wurde nicht gespeichert')).not.toBeInTheDocument()
  })

  it('shows the reason if the server rejects the input', async () => {
    acceptPosts(() =>
      HttpResponse.json({ status: 400, errors: ['prizes: must be unique'] }, { status: 400 }),
    )
    const { user, fillBasics } = await open()
    await fillBasics()
    await user.click(button(SAVE))
    await waitFor(() => {
      expect(shown('Das Event wurde nicht gespeichert')).toBeVisible()
    })
    expect(shown(/Der Server hat die Eingaben abgelehnt/)).toBeVisible()
    expect(shown(/prizes: must be unique/)).toBeVisible()
    expect(field('Name')).toHaveValue('Quick Draft')
  })

  it('keeps the input if the server is unavailable and can send it again', async () => {
    const answers = [() => new HttpResponse(null, { status: 503 }), created]
    const bodies = acceptPosts(() => (answers.shift() ?? created)())
    const { user, fillBasics, router } = await open()
    await fillBasics()
    await user.click(button(SAVE))
    await waitFor(() => {
      expect(shown('Das Event wurde nicht gespeichert')).toBeVisible()
    })
    expect(shown(/Der Server antwortet gerade nicht/)).toBeVisible()
    await waitFor(() => {
      expect(screen.getByTestId('announcer')).toHaveTextContent(
        'Das Event wurde nicht gespeichert. Der Server antwortet gerade nicht.',
      )
    })
    expect(field('Name')).toHaveValue('Quick Draft')
    expect(button(SAVE)).toHaveFocus()

    await user.click(button(SAVE))
    await waitFor(() => {
      expect(router.currentRoute.value.name).toBe('detail')
    })
    expect(bodies).toHaveLength(2)
  })
})

describe('leaving the page', () => {
  const leaveByTab = () => {
    const event = new Event('beforeunload', { cancelable: true })
    window.dispatchEvent(event)
    return event.defaultPrevented
  }

  it('does not ask without changes', async () => {
    const { user, type, router } = await open()
    await type(field('Max. Siege'), '5')
    await type(field('Max. Siege'), '7')
    expect(leaveByTab()).toBe(false)
    await user.click(screen.getByRole('link', { name: 'Abbrechen' }))
    await flushPromises()
    expect(router.currentRoute.value.name).toBe('overview')
  })

  it.each(['Abbrechen', 'Alle Events', 'Magic Arena EV'])(
    'asks before discarding changes via "%s"',
    async (name) => {
      const { user, type, router } = await open()
      await type(field('Name'), 'Quick Draft')
      expect(leaveByTab()).toBe(true)

      await user.click(screen.getByRole('link', { name }))
      const dialog = await screen.findByRole('alertdialog', { name: 'Eingaben verwerfen?' })
      expect(dialog).toHaveAccessibleDescription('Das Event ist noch nicht gespeichert.')
      await waitFor(() => {
        expect(button('Weiter bearbeiten')).toHaveFocus()
      })
      await user.click(button('Weiter bearbeiten'))
      await waitFor(() => {
        expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
      })
      expect(router.currentRoute.value.name).toBe('create')
      expect(field('Name')).toHaveValue('Quick Draft')
      await waitFor(() => {
        expect(screen.getByRole('link', { name })).toHaveFocus()
      })

      await user.click(screen.getByRole('link', { name }))
      await user.click(await screen.findByRole('button', { name: 'Verwerfen' }))
      await waitFor(() => {
        expect(router.currentRoute.value.name).toBe('overview')
      })
      expect(leaveByTab()).toBe(false)
      // Der geschlossene Dialog darf den Fokus nicht auf den Link zurückholen.
      await new Promise((resolve) => setTimeout(resolve, 20))
      expect(screen.getByRole('heading', { level: 1 })).toHaveFocus()
    },
  )

  it('does not claim that nothing is saved while the event is being saved', async () => {
    acceptPosts(async () => {
      await delay('infinite')
      return created()
    })
    const { user, fillBasics } = await open()
    await fillBasics()
    await user.click(button(SAVE))
    await user.click(screen.getByRole('link', { name: 'Abbrechen' }))
    expect(await screen.findByRole('alertdialog')).toHaveAccessibleDescription(
      'Das Event wird gerade gespeichert und kann trotzdem entstehen.',
    )
  })

  it('goes to the page that was asked for last', async () => {
    const { user, type, router } = await open()
    await type(field('Name'), 'Quick Draft')
    void router.push('/events/4')
    await screen.findByRole('alertdialog')
    void router.push('/events/2')
    await flushPromises()
    await user.click(button('Verwerfen'))
    await waitFor(() => {
      expect(router.currentRoute.value.path).toBe('/events/2')
    })
  })

  it('asks on browser back and stays on Escape', async () => {
    const { user, type, router } = await open()
    await router.push('/')
    await router.push('/events/new')
    await type(field('Name'), 'Quick Draft')
    router.back()
    await screen.findByRole('alertdialog')
    await user.keyboard('{Escape}')
    await waitFor(() => {
      expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
    })
    expect(router.currentRoute.value.name).toBe('create')
    expect(field('Name')).toHaveValue('Quick Draft')
  })
})
