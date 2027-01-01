import { screen } from '@testing-library/dom'
import { describe, expect, it } from 'vitest'
import type { EventEvaluation, Money } from '@/domain/events'
import { render } from '@/test/render'
import ExpectedValue from './ExpectedValue.vue'

const gems = (amount: number): Money => ({ amount, currency: 'GEMS' })
const evaluation = (net: number): EventEvaluation => ({
  eventId: 1,
  winProbability: 0.575,
  winCountProbabilities: [],
  expectedPrizeValue: gems(net + 1500),
  entryFee: gems(1500),
  expectedNetWinnings: gems(net),
})
const show = (net: number, isStale = false) =>
  render(ExpectedValue, { props: { evaluation: evaluation(net), isStale } })

describe('ExpectedValue', () => {
  it.each([
    [338.36, '+338,36', 'im Schnitt ein Gewinn', 'text-success'],
    [-680.47, '−680,47', 'im Schnitt ein Verlust', 'text-error'],
    [0, '0', 'im Schnitt weder Gewinn noch Verlust', 'text-default'],
  ])('shows %d with sign, color and words', (net, amount, words, color) => {
    show(net)
    const value = screen.getByText(amount, { selector: 'strong' })
    expect(value).toBeVisible()
    expect(value.closest('p')).toHaveClass(color)
    expect(screen.getByText(words).closest('p')).toHaveClass(color)
    expect(screen.getByText(/pro Teilnahme bei 57,5 % Winrate/)).toBeVisible()
  })

  it('loses its color while a new result is loading', () => {
    show(338.36, true)
    const value = screen.getByText('+338,36').closest('p')
    expect(value).toHaveClass('text-muted')
    expect(value).not.toHaveClass('text-success')
  })

  it('uses a smaller font for long amounts', () => {
    const classOf = (net: number) => {
      const { wrapper } = show(net)
      const { className } = wrapper.get('strong').element
      wrapper.unmount()
      return className
    }
    expect(classOf(-13306.21)).toBe(classOf(-680.47))
    expect(classOf(-113306.21)).not.toBe(classOf(-680.47))
  })
})
