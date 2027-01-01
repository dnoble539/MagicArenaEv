import { screen, waitFor } from '@testing-library/dom'
import { flushPromises } from '@vue/test-utils'
import { http, HttpResponse } from 'msw'
import { beforeEach, describe, expect, it } from 'vitest'
import { useAnnouncer } from '@/composables/useAnnouncer'
import { renderApp } from '@/test/render'
import { server } from '@/test/server'

describe('App', () => {
  beforeEach(() => {
    server.use(http.get('/api/events', () => HttpResponse.json([])))
  })

  it('has a banner with a link to the overview and a main area', async () => {
    await renderApp('/')
    expect(screen.getByRole('banner')).toBeVisible()
    expect(screen.getByRole('link', { name: 'Magic Arena EV' })).toHaveAttribute('href', '/')
    expect(screen.getByRole('main')).toBeVisible()
  })

  it('moves the focus to the heading after a navigation, but not on first load', async () => {
    const { router } = await renderApp('/')
    expect(document.body).toHaveFocus()
    await router.push('/events/new')
    await waitFor(() => {
      expect(screen.getByRole('heading', { level: 1 })).toHaveFocus()
    })
  })

  it('has a permanent live region for announcements', async () => {
    await renderApp('/')
    const region = screen.getByTestId('announcer')
    expect(region).toHaveAttribute('role', 'status')
    useAnnouncer().announce('Hallo')
    await waitFor(() => {
      expect(region).toHaveTextContent('Hallo')
    })
  })

  it.each(['/gibt-es-nicht', '/events/abc'])('explains the unknown address %s', async (path) => {
    await renderApp(path)
    expect(screen.getByRole('heading', { name: 'Seite nicht gefunden' })).toBeVisible()
    expect(screen.getByRole('link', { name: 'Alle Events' })).toHaveAttribute('href', '/')
  })

  it('clears the last announcement on a new page and in a new language', async () => {
    const { router, user } = await renderApp('/')
    await waitFor(() => {
      expect(screen.getByTestId('announcer')).toHaveTextContent('Noch kein Event angelegt')
    })
    await user.click(screen.getByRole('button', { name: 'EN English' }))
    await flushPromises()
    expect(screen.getByTestId('announcer')).toBeEmptyDOMElement()

    useAnnouncer().announce('Old')
    await flushPromises()
    await router.push('/gibt-es-nicht')
    await flushPromises()
    expect(screen.getByTestId('announcer')).toBeEmptyDOMElement()
  })

  it('has no region for toasts, because there are none', async () => {
    await renderApp('/')
    expect(screen.queryByRole('region', { name: /F8/ })).not.toBeInTheDocument()
  })
})
