import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'
import evaluationFixture from '@/test/fixtures/evaluation-championship-50.json'
import eventsFixture from '@/test/fixtures/events.json'
import { server } from '@/test/server'
import { ApiError } from './apiError'
import { createEvent, evaluateEvent, fetchEvent, fetchEvents } from './eventApi'

const failure = async (request: Promise<unknown>): Promise<ApiError> => {
  const error = await request.then(
    () => undefined,
    (reason: unknown) => reason,
  )
  if (!(error instanceof ApiError)) throw new Error('expected an ApiError')
  return error
}

describe('reading', () => {
  it('returns all events', async () => {
    server.use(http.get('/api/events', () => HttpResponse.json(eventsFixture)))
    expect(await fetchEvents()).toEqual(eventsFixture)
  })

  it('returns one event', async () => {
    server.use(http.get('/api/events/1', () => HttpResponse.json(eventsFixture[0])))
    expect((await fetchEvent(1)).name).toBe('Premier Draft')
  })

  it('sends the win probability and returns the evaluation', async () => {
    let query: string | null = null
    server.use(
      http.get('/api/events/5/evaluation', ({ request }) => {
        query = new URL(request.url).searchParams.get('winProbability')
        return HttpResponse.json(evaluationFixture)
      }),
    )
    const evaluation = await evaluateEvent(5, 0.5)
    expect(query).toBe('0.5')
    expect(evaluation.winCountProbabilities).toHaveLength(8)
  })
})

describe('creating', () => {
  const body = {
    name: 'Quick Draft',
    maxWins: 7,
    maxLosses: 3,
    entryFee: { amount: 750, currency: 'GEMS' as const },
    prizes: [{ type: 'CASH' as const, wins: 7, amount: 950, currency: 'GEMS' as const }],
  }

  it('posts the event as JSON and returns the stored event', async () => {
    let sent: unknown
    server.use(
      http.post('/api/events', async ({ request }) => {
        sent = await request.json()
        return HttpResponse.json({ id: 9, ...body }, { status: 201 })
      }),
    )
    expect((await createEvent(body)).id).toBe(9)
    expect(sent).toEqual(body)
  })
})

describe('failures', () => {
  it.each([
    [400, 'invalid'],
    [404, 'notFound'],
    [409, 'conflict'],
    [422, 'notConvertible'],
    [500, 'unavailable'],
    [418, 'unavailable'],
  ] as const)('maps status %d to %s', async (status, kind) => {
    server.use(http.get('/api/events', () => HttpResponse.json({ detail: 'x' }, { status })))
    expect((await failure(fetchEvents())).kind).toBe(kind)
  })

  it('keeps the messages of a 400 for display', async () => {
    server.use(
      http.post('/api/events', () =>
        HttpResponse.json({ detail: 'Invalid.', errors: ['name: fehlt'] }, { status: 400 }),
      ),
    )
    const error = await failure(createEvent({} as never))
    expect(error.details).toEqual(['name: fehlt'])
  })

  it('falls back to the detail text of a 400 without a list', async () => {
    server.use(
      http.get('/api/events', () => HttpResponse.json({ detail: 'Bad prize' }, { status: 400 })),
    )
    expect((await failure(fetchEvents())).details).toEqual(['Bad prize'])
  })

  it.each([502, 400])('copes with status %d that is not JSON', async (status) => {
    server.use(http.get('/api/events', () => new HttpResponse('<html></html>', { status })))
    expect((await failure(fetchEvents())).details).toEqual([])
  })

  it('reports an unreachable server', async () => {
    server.use(http.get('/api/events', () => HttpResponse.error()))
    expect((await failure(fetchEvents())).kind).toBe('unavailable')
  })

  it.each(['<html></html>', '{"unexpected":true}'])(
    'rejects a successful answer in the wrong format: %s',
    async (text) => {
      server.use(http.get('/api/events', () => new HttpResponse(text)))
      expect((await failure(fetchEvents())).kind).toBe('unavailable')
    },
  )

  it('passes on an abort unchanged', async () => {
    const controller = new AbortController()
    controller.abort()
    await expect(fetchEvents(controller.signal)).rejects.toHaveProperty('name', 'AbortError')
  })
})
