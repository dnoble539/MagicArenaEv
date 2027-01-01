import { screen, within } from '@testing-library/dom'
import { describe, expect, it } from 'vitest'
import type { Prize } from '@/domain/events'
import { render } from '@/test/render'
import PrizeTable from './PrizeTable.vue'

const prizes: Prize[] = [
  { type: 'EVENT_ENTRY', wins: 1, eventId: 4 },
  { type: 'CASH', wins: 1, amount: 20, currency: 'EURO' },
  { type: 'EVENT_ENTRY', wins: 1, eventId: 9 },
  { type: 'CASH', wins: 1, amount: 200, currency: 'GEMS' },
  { type: 'CASH', wins: 1, amount: 100, currency: 'GEMS' },
]
const show = (names: Record<number, string>) =>
  render(PrizeTable, {
    props: {
      event: {
        id: 1,
        name: 'Draft',
        maxWins: 1,
        maxLosses: 3,
        entryFee: { amount: 1500, currency: 'GEMS' },
        prizes,
      },
      eventName: (id: number) => names[id],
      withoutProbabilities: true,
    },
  })
const shownPrizes = () =>
  within(screen.getByRole('row', { name: /^1 / }))
    .getAllByRole('listitem')
    .map((item) => item.textContent.replace(/\s+/g, ' ').trim())

describe('PrizeTable', () => {
  it('sorts money before events, then by currency and amount or name', () => {
    show({ 4: 'Zweikampf', 9: 'Arena Direct' })
    expect(shownPrizes()).toEqual(['100 Gems', '200 Gems', '20 €', 'Arena Direct', 'Zweikampf'])
  })

  it('does not link an event whose name is still loading', () => {
    show({})
    expect(screen.queryByRole('link')).not.toBeInTheDocument()
    expect(shownPrizes()).toHaveLength(5)
  })
})
