import type { APIRequestContext } from '@playwright/test'
import { CONTENT_SECURITY_POLICY } from '../../content-security-policy'
import { expect, test } from './support'

const UNKNOWN_ASSET = '/assets/gibt-es-nicht.js'

async function scriptPath(request: APIRequestContext) {
  const html = await (await request.get('/')).text()
  return /src="(\/assets\/[^"]+\.js)"/.exec(html)?.[1] ?? ''
}

test('sends security headers with every answer, errors included', async ({ request }) => {
  const paths = ['/', '/events/5', await scriptPath(request), UNKNOWN_ASSET, '/api/events']
  for (const path of [...paths, '/api/events/999999', '/swagger-ui/index.html']) {
    const headers = (await request.get(path)).headers()
    expect.soft(headers, path).toMatchObject({
      'content-security-policy': CONTENT_SECURITY_POLICY,
      'x-content-type-options': 'nosniff',
      'referrer-policy': 'same-origin',
      server: 'nginx',
    })
  }
})

test('revalidates the page on every visit', async ({ request }) => {
  const response = await request.get('/')
  expect(response.headers()['cache-control']).toBe('no-cache')
})

test('compresses hashed assets and caches them for good', async ({ request }) => {
  const response = await request.get(await scriptPath(request))
  expect(response.status()).toBe(200)
  expect(response.headers()).toMatchObject({
    'cache-control': 'public, max-age=31536000, immutable',
    'content-encoding': 'gzip',
  })
})

test('answers an unknown asset with a 404 that is not cached', async ({ request }) => {
  const response = await request.get(UNKNOWN_ASSET)
  expect(response.status()).toBe(404)
  expect(response.headers()['cache-control']).toBeUndefined()
})

test('serves the app for a deep link', async ({ request }) => {
  const response = await request.get('/events/5')
  expect(response.status()).toBe(200)
  expect(response.headers()['cache-control']).toBe('no-cache')
  expect(await response.text()).toBe(await (await request.get('/')).text())
})

test('passes API answers and errors through', async ({ request }) => {
  const events = await request.get('/api/events')
  expect(events.status()).toBe(200)
  expect(await events.json()).toContainEqual(expect.objectContaining({ name: 'Premier Draft' }))

  const unknown = await request.get('/api/events/999999')
  expect(unknown.status()).toBe(404)
  expect(unknown.headers()['content-type']).toContain('application/problem+json')
})

test('points to a created event under the public address', async ({ request, baseURL }) => {
  const response = await request.post('/api/events', {
    data: {
      name: `Location-Test ${Date.now()}`,
      maxWins: 1,
      maxLosses: 1,
      entryFee: { amount: 0, currency: 'GEMS' },
      prizes: [],
    },
  })
  expect(response.status()).toBe(201)
  const { id } = (await response.json()) as { id: number }
  expect(response.headers()['location']).toBe(`${baseURL ?? ''}/api/events/${id}`)
})

test('accepts events only as JSON, which other sites cannot send without permission', async ({
  request,
}) => {
  for (const contentType of ['text/plain', 'application/x-www-form-urlencoded']) {
    const response = await request.post('/api/events', {
      headers: { 'Content-Type': contentType },
      data: '{}',
    })
    expect(response.status(), contentType).toBe(415)
  }
})

test('loads Swagger UI under the same security policy', async ({ page, baseURL }) => {
  await page.goto('/swagger-ui.html')
  await expect(page.getByRole('heading', { name: 'Magic Arena EV' })).toBeVisible()
  await expect(page.getByText('List all events')).toBeVisible()
  // Die Auswahl des Servers hat keinen zugänglichen Namen.
  await expect(page.getByRole('combobox')).toHaveValue(baseURL ?? '')
})

test('rejects unknown host names, so that no foreign site can reach the API', async ({
  request,
}) => {
  for (const path of ['/', '/api/events']) {
    const response = await request.get(path, { headers: { Host: 'evil.example' } })
    expect(response.status(), path).toBe(421)
  }
})
