import { z } from 'zod'
import { CURRENCIES } from '@/domain/events'
import type { EventEvaluation, MagicEvent, Money, Prize } from '@/domain/events'

// zod übersetzt Schemata sonst zur Laufzeit per eval, das verbietet die Content-Security-Policy.
z.config({ jitless: true })

const currency = z.enum(CURRENCIES)

const money: z.ZodType<Money> = z.object({ amount: z.number(), currency })

const prize: z.ZodType<Prize> = z.discriminatedUnion('type', [
  z.object({ type: z.literal('CASH'), wins: z.int(), amount: z.number(), currency }),
  z.object({ type: z.literal('EVENT_ENTRY'), wins: z.int(), eventId: z.int() }),
])

export const magicEventSchema: z.ZodType<MagicEvent> = z.object({
  id: z.int(),
  name: z.string(),
  maxWins: z.int(),
  maxLosses: z.int(),
  entryFee: money,
  prizes: z.array(prize),
})

export const magicEventsSchema = z.array(magicEventSchema)

export const evaluationSchema: z.ZodType<EventEvaluation> = z.object({
  eventId: z.int(),
  winProbability: z.number(),
  winCountProbabilities: z.array(z.object({ wins: z.int(), probability: z.number() })),
  expectedPrizeValue: money,
  entryFee: money,
  expectedNetWinnings: money,
})

export const problemSchema = z.object({
  detail: z.string().optional(),
  errors: z.array(z.string()).optional(),
})
