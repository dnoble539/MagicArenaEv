import { screen, waitFor, within } from '@testing-library/dom'
import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'
import type { MagicEvent } from '@/domain/events'
import events from '@/test/fixtures/events.json'
import { renderApp } from '@/test/render'
import { server } from '@/test/server'

const event = (id: number, name: string): MagicEvent => ({
  id,
  name,
  maxWins: 7,
  maxLosses: 3,
  entryFee: { amount: 819.5, currency: 'EURO' },
  prizes: [],
})

const respondWith = (body: unknown[]) => {
  server.use(http.get('/api/events', () => HttpResponse.json(body)))
}
const announcement = () => screen.getByTestId('announcer').textContent

/** Die Namen stehen als Zeilenköpfe in der Tabelle. */
const shownNames = () => screen.getAllByRole('rowheader').map((cell) => cell.textContent.trim())

describe('OverviewPage', () => {
  it('lists every event with its key figures, sorted by name', async () => {
    respondWith(events)
    await renderApp('/')
    await screen.findByRole('table')
    expect(shownNames()).toEqual([
      'Limited Championship',
      'Limited Championship Day 2',
      'Pioneer Event',
      'Premier Draft',
      'Secrets of Strixhaven Arena Direct',
    ])
    expect(screen.getAllByRole('columnheader')).toHaveLength(4)

    const row = screen.getByRole('row', { name: /Premier Draft/ })
    const cells = within(row).getAllByRole('cell')
    expect(cells.map((cell) => cell.textContent.trim())).toEqual(['7', '3', '1.500 Gems'])
    expect(announcement()).toBe('5 Events geladen')
  })

  it('links every name to its event and has no other control in the row', async () => {
    respondWith(events)
    const { router, user } = await renderApp('/')
    const row = await screen.findByRole('row', { name: /Pioneer Event/ })
    expect(within(row).queryByRole('button')).not.toBeInTheDocument()
    const link = within(row).getByRole('link', { name: 'Pioneer Event' })
    expect(link).toHaveAttribute('href', '/events/2')
    await user.click(link)
    await waitFor(() => {
      expect(router.currentRoute.value.path).toBe('/events/2')
    })
  })

  it('formats and sorts again when the language changes', async () => {
    respondWith([event(1, 'Zebra'), event(2, 'Äther'), event(3, 'Auge')])
    const { user } = await renderApp('/')
    await screen.findByRole('table')
    expect(shownNames()).toEqual(['Äther', 'Auge', 'Zebra'])
    expect(screen.getAllByText('819,50')).toHaveLength(3)
    await user.click(screen.getByRole('button', { name: /English/ }))
    expect(shownNames()).toEqual(['Äther', 'Auge', 'Zebra'])
    expect(screen.getAllByText('819.50')).toHaveLength(3)
    expect(screen.getByRole('columnheader', { name: 'Entry fee' })).toBeVisible()
  })

  it('leads to the create page with a link', async () => {
    respondWith(events)
    await renderApp('/')
    await screen.findByRole('table')
    expect(screen.getByRole('link', { name: 'Event anlegen' })).toHaveAttribute(
      'href',
      '/events/new',
    )
  })

  it('shows and announces that it is loading', async () => {
    server.use(http.get('/api/events', () => new Promise(() => undefined)))
    await renderApp('/')
    expect(screen.getByRole('heading', { level: 1, name: 'Events' })).toBeVisible()
    // Die Platzhalter sind für Screenreader ausgeblendet.
    expect(screen.queryByRole('table')).not.toBeInTheDocument()
    expect(screen.getByRole('table', { hidden: true })).toBeVisible()
    expect(screen.getAllByText('Events werden geladen').length).toBeGreaterThan(0)
    expect(announcement()).toBe('Events werden geladen')
    expect(screen.getByRole('link', { name: 'Event anlegen' })).toBeVisible()
  })

  it('invites to create the first event, with a single button', async () => {
    respondWith([])
    await renderApp('/')
    expect(await screen.findByRole('heading', { name: 'Noch kein Event angelegt' })).toBeVisible()
    expect(screen.getAllByRole('link', { name: 'Event anlegen' })).toHaveLength(1)
    expect(screen.queryByRole('table')).not.toBeInTheDocument()
    expect(announcement()).toBe('Noch kein Event angelegt')
  })

  it('offers a retry after a failure and then continues at the heading', async () => {
    server.use(http.get('/api/events', () => new HttpResponse(null, { status: 502 })))
    const { user } = await renderApp('/')
    expect(await screen.findByText('Die Events konnten nicht geladen werden')).toBeVisible()
    expect(screen.queryByRole('table', { hidden: true })).not.toBeInTheDocument()
    expect(announcement()).toBe(
      'Die Events konnten nicht geladen werden. Der Server antwortet gerade nicht.',
    )

    respondWith(events)
    await user.click(screen.getByRole('button', { name: 'Erneut versuchen' }))
    expect(await screen.findByRole('table')).toBeVisible()
    expect(screen.queryByText('Die Events konnten nicht geladen werden')).not.toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 1 })).toHaveFocus()
  })

  it('keeps the failure and the focused button while retrying', async () => {
    server.use(http.get('/api/events', () => HttpResponse.error()))
    const { user } = await renderApp('/')
    const button = await screen.findByRole('button', { name: 'Erneut versuchen' })
    server.use(http.get('/api/events', () => new Promise(() => undefined)))
    await user.click(button)
    expect(button).toHaveFocus()
    expect(button).toHaveAttribute('aria-disabled', 'true')
    expect(screen.getByText('Die Events konnten nicht geladen werden')).toBeVisible()
  })
})
