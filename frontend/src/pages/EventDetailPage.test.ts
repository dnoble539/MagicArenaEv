import { screen, waitFor, within } from '@testing-library/dom'
import { http, HttpResponse } from 'msw'
import { afterEach, describe, expect, it } from 'vitest'
import type { Locale } from '@/domain/locale'
import championship50 from '@/test/fixtures/evaluation-championship-50.json'
import championship57 from '@/test/fixtures/evaluation-championship-57.json'
import allEvents from '@/test/fixtures/events.json'
import { renderApp } from '@/test/render'
import { server } from '@/test/server'

type Resolver = Parameters<typeof http.get>[1]

const EVENT = '/api/events/5'
const EVALUATION = '/api/events/5/evaluation'

const championship = allEvents.find(({ id }) => id === 5)
const answer = (body: unknown) => () => HttpResponse.json(body as object)
const failure =
  (status: number): Resolver =>
  () =>
    new HttpResponse(null, { status })
const never: Resolver = () => new Promise(() => undefined)

/** Gibt das Backend vor und merkt sich, für welche Winrates es gefragt wurde. */
function mockBackend(answers: { event?: Resolver; evaluation?: Resolver; events?: Resolver } = {}) {
  const winProbabilities: (string | null)[] = []
  const evaluation = answers.evaluation ?? answer(championship50)
  server.use(
    http.get('/api/events', answers.events ?? answer(allEvents)),
    http.get(EVENT, answers.event ?? answer(championship)),
    http.get(EVALUATION, (info) => {
      winProbabilities.push(new URL(info.request.url).searchParams.get('winProbability'))
      return evaluation(info)
    }),
  )
  return winProbabilities
}

/** Beantwortet ab jetzt jede Winrate so; die Liste der gefragten Winrates läuft weiter. */
function evaluateWith(resolver: Resolver, winProbabilities: (string | null)[]) {
  server.use(
    http.get(EVALUATION, (info) => {
      winProbabilities.push(new URL(info.request.url).searchParams.get('winProbability'))
      return resolver(info)
    }),
  )
}

const renderDetail = (locale?: Locale) => renderApp('/events/5', locale)
/** Sichtbarer und vorgelesener Text, zwischen zwei Elementen steht ein Leerzeichen. */
const readable = (element: HTMLElement) => {
  const texts: string[] = []
  const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT)
  while (walker.nextNode()) texts.push(walker.currentNode.textContent ?? '')
  return texts.join(' ').replace(/\s+/g, ' ').trim()
}
const page = () => within(screen.getByRole('main'))
const announcement = () => readable(screen.getByTestId('announcer'))
const expectAnnouncement = (text: string) =>
  waitFor(() => {
    expect(announcement()).toBe(text)
  })
const winRateField = () => screen.getByRole('textbox', { name: 'Deine Winrate pro Spiel' })
const expectedValue = () => screen.findByRole('region', { name: 'Erwartungswert (EV)' })
const winCountRow = (wins: number) =>
  within(screen.getByRole('table')).getByRole('row', { name: new RegExp(`^${String(wins)} `) })

describe('EventDetailPage', () => {
  describe('on load', () => {
    it('shows the key figures of the event', async () => {
      mockBackend()
      await renderDetail()
      expect(
        await screen.findByRole('heading', { level: 1, name: 'Limited Championship' }),
      ).toBeVisible()
      expect(document.title).toBe('Limited Championship – Magic Arena EV')
      expect(screen.getAllByRole('term').slice(0, 3).map(readable)).toEqual([
        'Max. Siege',
        'Max. Niederlagen',
        'Startgebühr',
      ])
      expect(screen.getAllByRole('definition').slice(0, 3).map(readable)).toEqual([
        '7',
        '2',
        '5.000 Gems',
      ])
    })

    it('evaluates a win rate of 50 %', async () => {
      const winProbabilities = mockBackend()
      await renderDetail()
      const result = await expectedValue()
      expect(winProbabilities).toEqual(['0.5'])
      expect(winRateField()).toHaveValue('50')
      expect(readable(result)).toContain('pro Teilnahme bei 50 % Winrate')
      expect(readable(result)).toContain('−3.306,21 Gems')
      expect(readable(result)).toContain('im Schnitt ein Verlust')
      expect(readable(result)).toContain('Erwarteter Preiswert 1.693,79 Gems')
      expect(readable(result)).toContain('Startgebühr −5.000 Gems')
      await expectAnnouncement(
        'Erwartungswert bei 50 % Winrate: −3.306,21 Gems, im Schnitt ein Verlust',
      )
    })

    it('shows prizes and probabilities in a table that names its win rate', async () => {
      mockBackend()
      await renderDetail()
      await expectedValue()
      const table = screen.getByRole('table')
      expect(readable(within(table).getByRole('caption'))).toBe(
        'Preise und Wahrscheinlichkeiten bei 50 % Winrate',
      )
      expect(within(table).getAllByRole('rowheader').map(readable)).toEqual(
        Array.from({ length: 8 }, (_, wins) => String(wins)),
      )
      expect(readable(winCountRow(0))).toBe('0 25,0 % Kein Preis')
      await within(table).findByRole('link')
      expect(readable(winCountRow(7))).toBe('7 3,5 % 5.500 Gems Limited Championship Day 2')
      expect(
        within(table).getByRole('link', { name: 'Limited Championship Day 2' }),
      ).toHaveAttribute('href', '/events/4')
    })

    it('shows the event while the evaluation is still loading', async () => {
      mockBackend({ evaluation: never })
      await renderDetail()
      await screen.findByRole('heading', { level: 1, name: 'Limited Championship' })
      expect(winRateField()).toBeEnabled()
      expect(screen.queryByRole('region', { name: 'Erwartungswert (EV)' })).not.toBeInTheDocument()
      expect(readable(winCountRow(4))).toBe('4 1.000 Gems')
      expect(screen.queryByText('Wird berechnet …')).not.toBeInTheDocument()
      await expectAnnouncement('Ergebnis wird berechnet')
    })

    it('has a heading and says so while the event is loading', async () => {
      mockBackend({ event: never, evaluation: never })
      await renderDetail()
      expect(screen.getByRole('heading', { level: 1, name: 'Event wird geladen' })).toBeVisible()
      await expectAnnouncement('Event wird geladen')
    })

    it('asks for the names of prize events only if there are any', async () => {
      const requests: string[] = []
      mockBackend({
        event: answer({ ...championship, prizes: [] }),
        events: () => {
          requests.push('/api/events')
          return HttpResponse.json(allEvents)
        },
      })
      await renderDetail()
      await expectedValue()
      expect(requests).toEqual([])
    })

    it('falls back to the number of a prize event when its name is not available', async () => {
      mockBackend({ events: failure(500) })
      await renderDetail()
      expect(await screen.findByRole('link', { name: 'Event #4' })).toHaveAttribute(
        'href',
        '/events/4',
      )
      expect(screen.queryByRole('button', { name: 'Erneut versuchen' })).not.toBeInTheDocument()
    })
  })

  describe('win rate', () => {
    it('is evaluated again when the field is left', async () => {
      const winProbabilities = mockBackend()
      const { user } = await renderDetail()
      await expectedValue()
      evaluateWith(answer(championship57), winProbabilities)
      await user.clear(winRateField())
      await user.type(winRateField(), '57')
      expect(winProbabilities).toEqual(['0.5'])
      await user.tab()
      await expectAnnouncement(
        'Erwartungswert bei 57 % Winrate: +338,36 Gems, im Schnitt ein Gewinn',
      )
      expect(winProbabilities).toEqual(['0.5', '0.57'])
      expect(readable(await expectedValue())).toContain('pro Teilnahme bei 57 % Winrate')
      expect(readable(screen.getByRole('caption'))).toContain('bei 57 % Winrate')
      expect(readable(winCountRow(1))).toContain('21,1 %')
    })

    it('is evaluated once on Enter and keeps the focus in the field', async () => {
      const winProbabilities = mockBackend()
      const { user } = await renderDetail()
      await expectedValue()
      await user.clear(winRateField())
      await user.type(winRateField(), '57,5{Enter}')
      await waitFor(() => {
        expect(winProbabilities).toEqual(['0.5', '0.575'])
      })
      expect(winRateField()).toHaveFocus()
      await user.tab()
      expect(winProbabilities).toHaveLength(2)
    })

    it('is not evaluated again without a change', async () => {
      const winProbabilities = mockBackend()
      const { user } = await renderDetail()
      await expectedValue()
      await user.clear(winRateField())
      await user.type(winRateField(), '50,0')
      await user.tab()
      expect(winRateField()).toHaveValue('50')
      expect(winProbabilities).toEqual(['0.5'])
    })

    it('explains an invalid value at the field and does not send it', async () => {
      const winProbabilities = mockBackend()
      const { user } = await renderDetail()
      await expectedValue()
      const message = 'Zahl von 0 bis 100 mit höchstens einer Nachkommastelle'
      await user.clear(winRateField())
      await user.type(winRateField(), '120')
      expect(screen.queryByText(message)).not.toBeInTheDocument()
      await user.tab()
      expect(winRateField()).toBeInvalid()
      expect(winRateField()).toHaveAccessibleDescription(message)
      await expectAnnouncement(message)
      expect(winProbabilities).toEqual(['0.5'])

      await user.clear(winRateField())
      await user.type(winRateField(), '50{Enter}')
      expect(winRateField()).toBeValid()
      expect(winRateField()).toHaveAccessibleDescription(/0 bis 100 %/)
    })

    it('follows the language of the page', async () => {
      const winProbabilities = mockBackend()
      const { user } = await renderDetail()
      await expectedValue()
      await user.clear(winRateField())
      await user.type(winRateField(), '57,5')
      await user.click(screen.getByRole('button', { name: /English/ }))
      expect(screen.getByRole('textbox', { name: 'Your win rate per game' })).toHaveValue('57.5')
      expect(winProbabilities).toEqual(['0.5', '0.575'])
    })

    it('keeps the old result labelled with its own win rate while loading', async () => {
      const winProbabilities = mockBackend()
      const { user } = await renderDetail()
      await expectedValue()
      evaluateWith(never, winProbabilities)
      await user.clear(winRateField())
      await user.type(winRateField(), '57')
      await user.tab()
      expect(page().getByText('Wird berechnet …')).toBeVisible()
      expect(winRateField()).toBeEnabled()
      expect(readable(await expectedValue())).toContain('bei 50 % Winrate −3.306,21 Gems')
      await expectAnnouncement('Wird berechnet …')
    })

    it('marks the old result as outdated even if the event itself is still loading', async () => {
      const winProbabilities = mockBackend({ event: never })
      const { user } = await renderDetail()
      await expectedValue()
      evaluateWith(never, winProbabilities)
      await user.clear(winRateField())
      await user.type(winRateField(), '57{Enter}')
      expect(page().getByText('Wird berechnet …')).toBeVisible()
    })

    it('ignores an older answer that arrives late', async () => {
      const winProbabilities = mockBackend()
      const { user } = await renderDetail()
      await expectedValue()
      let answerLate = () => {}
      evaluateWith(
        () =>
          new Promise((resolve) => {
            answerLate = () => {
              resolve(HttpResponse.json({ ...championship50, winProbability: 0.4 }))
            }
          }),
        winProbabilities,
      )
      await user.clear(winRateField())
      await user.type(winRateField(), '40{Enter}')
      await waitFor(() => {
        expect(winProbabilities).toHaveLength(2)
      })
      evaluateWith(answer(championship57), winProbabilities)
      await user.clear(winRateField())
      await user.type(winRateField(), '57{Enter}')
      await expectAnnouncement(
        'Erwartungswert bei 57 % Winrate: +338,36 Gems, im Schnitt ein Gewinn',
      )
      answerLate()
      await new Promise((resolve) => setTimeout(resolve, 50))
      expect(readable(await expectedValue())).toContain('bei 57 % Winrate')
    })
  })

  describe('failures', () => {
    it.each([404, 400])('explains that there is no such event (%d)', async (status) => {
      mockBackend({ event: failure(status), evaluation: failure(status) })
      await renderDetail()
      expect(
        await screen.findByRole('heading', { level: 1, name: 'Event nicht gefunden' }),
      ).toBeVisible()
      expect(screen.getByText(/Dieses Event gibt es nicht/)).toBeVisible()
      expect(screen.getByRole('link', { name: 'Alle Events' })).toHaveAttribute('href', '/')
      expect(screen.queryByRole('textbox')).not.toBeInTheDocument()
      expect(screen.queryByRole('table')).not.toBeInTheDocument()
      await expectAnnouncement('Event nicht gefunden')
    })

    it('offers a retry when the event cannot be loaded', async () => {
      const winProbabilities = mockBackend({ event: failure(503), evaluation: failure(503) })
      const { user } = await renderDetail()
      expect(await screen.findByText('Das Event konnte nicht geladen werden')).toBeVisible()
      expect(screen.getByRole('heading', { level: 1, name: 'Event #5' })).toBeVisible()
      expect(screen.getAllByRole('button', { name: 'Erneut versuchen' })).toHaveLength(1)
      expect(screen.queryByRole('textbox')).not.toBeInTheDocument()
      await expectAnnouncement(
        'Das Event konnte nicht geladen werden. Der Server antwortet gerade nicht.',
      )

      server.use(http.get(EVENT, answer(championship)))
      evaluateWith(answer(championship50), winProbabilities)
      await user.click(screen.getByRole('button', { name: 'Erneut versuchen' }))
      expect(await expectedValue()).toBeVisible()
      expect(screen.getByRole('heading', { level: 1, name: 'Limited Championship' })).toHaveFocus()
      expect(winProbabilities).toEqual(['0.5', '0.5'])
    })

    it('keeps event and prizes when the first evaluation fails', async () => {
      const winProbabilities = mockBackend({ evaluation: failure(500) })
      const { user } = await renderDetail()
      expect(await screen.findByText('Das Ergebnis konnte nicht berechnet werden')).toBeVisible()
      expect(screen.getByRole('heading', { level: 1, name: 'Limited Championship' })).toBeVisible()
      expect(readable(screen.getByRole('caption'))).toBe('Preise')
      expect(screen.getAllByRole('columnheader')).toHaveLength(2)
      expect(readable(winCountRow(4))).toBe('4 1.000 Gems')
      await expectAnnouncement(
        'Das Ergebnis konnte nicht berechnet werden. Der Server antwortet gerade nicht.',
      )

      evaluateWith(answer(championship50), winProbabilities)
      await user.click(screen.getByRole('button', { name: 'Erneut versuchen' }))
      expect(await expectedValue()).toBeVisible()
      expect(screen.getByRole('heading', { level: 1 })).toHaveFocus()
      expect(screen.queryByRole('button', { name: 'Erneut versuchen' })).not.toBeInTheDocument()
    })

    it('keeps the old result and says so when a new win rate fails', async () => {
      const winProbabilities = mockBackend()
      const { user } = await renderDetail()
      await expectedValue()
      evaluateWith(failure(500), winProbabilities)
      await user.clear(winRateField())
      await user.type(winRateField(), '60')
      await user.tab()
      expect(
        await screen.findByText('Die neue Winrate konnte nicht berechnet werden'),
      ).toBeVisible()
      expect(
        page().getByText(/Der Server antwortet gerade nicht. Du siehst weiter das Ergebnis für 50/),
      ).toBeVisible()
      expect(winRateField()).toHaveValue('60')
      expect(readable(await expectedValue())).toContain('bei 50 % Winrate −3.306,21 Gems')

      // Das Feld unverändert zu verlassen sendet nichts, nur der Button.
      await user.click(winRateField())
      await user.tab()
      expect(winProbabilities).toEqual(['0.5', '0.6'])
      evaluateWith(answer({ ...championship57, winProbability: 0.6 }), winProbabilities)
      await user.click(screen.getByRole('button', { name: 'Erneut versuchen' }))
      await waitFor(async () => {
        expect(readable(await expectedValue())).toContain('bei 60 % Winrate')
      })
      expect(winProbabilities).toEqual(['0.5', '0.6', '0.6'])
    })
  })

  describe('without an exchange rate', () => {
    const goldPrize = { type: 'CASH', wins: 7, amount: 300, currency: 'GOLD' }

    it('names the currencies and shows only the prizes', async () => {
      mockBackend({
        event: answer({ ...championship, prizes: [goldPrize] }),
        evaluation: failure(422),
      })
      await renderDetail()
      expect(await screen.findByText('Dieses Event lässt sich nicht auswerten')).toBeVisible()
      expect(
        screen.getByText(
          'Die Startgebühr ist in Gems, mindestens ein Preis in Gold. Dafür gibt es keinen Wechselkurs.',
        ),
      ).toBeVisible()
      expect(screen.queryByRole('textbox')).not.toBeInTheDocument()
      expect(screen.queryByRole('region', { name: 'Erwartungswert (EV)' })).not.toBeInTheDocument()
      expect(screen.queryByRole('button', { name: 'Erneut versuchen' })).not.toBeInTheDocument()
      expect(readable(screen.getByRole('caption'))).toBe('Preise')
      expect(screen.getAllByRole('columnheader').map(readable)).toEqual(['Siege', 'Preise'])
      expect(readable(winCountRow(7))).toBe('7 300 Gold')
      await waitFor(() => {
        expect(announcement()).toMatch(/^Dieses Event lässt sich nicht auswerten/)
      })
    })

    it('names several currencies', async () => {
      mockBackend({
        event: answer({
          ...championship,
          prizes: [goldPrize, { type: 'CASH', wins: 7, amount: 1, currency: 'EURO' }],
        }),
        evaluation: failure(422),
      })
      await renderDetail()
      expect(await page().findByText(/Preise gibt es auch in Gold und Euro/)).toBeVisible()
    })

    it('stays general when a prize event can be the cause', async () => {
      const euroPrize = { type: 'CASH', wins: 7, amount: 1, currency: 'EURO' }
      const prizes = [euroPrize, { type: 'EVENT_ENTRY', wins: 7, eventId: 4 }]
      mockBackend({ event: answer({ ...championship, prizes }), evaluation: failure(422) })
      await renderDetail()
      expect(await screen.findByText(/^Für mindestens eine der beteiligten/)).toBeVisible()
    })

    it('stays general when the cause is not visible in the event itself', async () => {
      mockBackend({ evaluation: failure(422) })
      await renderDetail()
      expect(
        await screen.findByText(
          'Für mindestens eine der beteiligten Währungen gibt es keinen Wechselkurs.',
        ),
      ).toBeVisible()
    })
  })

  describe('after the event was created', () => {
    afterEach(() => {
      window.history.replaceState(null, '')
    })

    it('does not ask for a win rate if the event cannot be evaluated', async () => {
      window.history.replaceState({ created: true }, '')
      mockBackend({ evaluation: failure(422) })
      await renderDetail()
      expect(await screen.findByText('Dieses Event lässt sich nicht auswerten')).toBeVisible()
      expect(page().getByText('Event gespeichert')).toBeVisible()
      expect(page().queryByText(/Gib deine Winrate ein/)).not.toBeInTheDocument()
    })

    it('confirms that it was saved even if it cannot be loaded afterwards', async () => {
      window.history.replaceState({ created: true }, '')
      mockBackend({ event: failure(503) })
      await renderDetail()
      expect(await page().findByText('Das Event konnte nicht geladen werden')).toBeVisible()
      expect(page().getByText('Event gespeichert')).toBeVisible()
    })

    it('confirms that it was saved, but only once', async () => {
      window.history.replaceState({ created: true }, '')
      mockBackend()
      const { wrapper } = await renderDetail()
      await expectedValue()
      expect(screen.getByText('Event gespeichert')).toBeVisible()
      await waitFor(() => {
        expect(announcement()).toMatch(/^Event gespeichert\. Erwartungswert bei 50 %/)
      })

      wrapper.unmount()
      await renderDetail()
      await expectedValue()
      expect(screen.queryByText('Event gespeichert')).not.toBeInTheDocument()
    })
  })
})
