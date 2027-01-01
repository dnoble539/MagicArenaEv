import type { z } from 'zod'
import type { EventEvaluation, MagicEvent, NewEvent } from '@/domain/events'
import { ApiError } from './apiError'
import { evaluationSchema, magicEventSchema, magicEventsSchema, problemSchema } from './schemas'

const EVENTS = '/api/events'

const isAbort = (reason: unknown) => reason instanceof Error && reason.name === 'AbortError'

async function request<T>(url: string, schema: z.ZodType<T>, init: RequestInit = {}): Promise<T> {
  try {
    const response = await fetch(url, init)
    if (!response.ok) throw ApiError.fromStatus(response.status, await readDetails(response))
    return schema.parse(await response.json())
  } catch (reason) {
    if (reason instanceof ApiError || isAbort(reason)) throw reason
    throw new ApiError('unavailable', [], { cause: reason })
  }
}

async function readDetails(response: Response): Promise<readonly string[]> {
  try {
    const problem = problemSchema.parse(await response.json())
    return problem.errors ?? (problem.detail ? [problem.detail] : [])
  } catch (reason) {
    if (isAbort(reason)) throw reason
    return []
  }
}

const withSignal = (signal?: AbortSignal): RequestInit => (signal ? { signal } : {})

export const fetchEvents = (signal?: AbortSignal): Promise<MagicEvent[]> =>
  request(EVENTS, magicEventsSchema, withSignal(signal))

export const fetchEvent = (id: number, signal?: AbortSignal): Promise<MagicEvent> =>
  request(`${EVENTS}/${id}`, magicEventSchema, withSignal(signal))

export const evaluateEvent = (
  id: number,
  winProbability: number,
  signal?: AbortSignal,
): Promise<EventEvaluation> =>
  request(
    `${EVENTS}/${id}/evaluation?${new URLSearchParams({ winProbability: String(winProbability) }).toString()}`,
    evaluationSchema,
    withSignal(signal),
  )

export const createEvent = (event: NewEvent, signal?: AbortSignal): Promise<MagicEvent> =>
  request(EVENTS, magicEventSchema, {
    ...withSignal(signal),
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(event),
  })
