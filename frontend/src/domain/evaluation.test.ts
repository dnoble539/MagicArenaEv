import { describe, expect, it } from 'vitest'
import { axisLabelStep, chartLabels, outcomeOf, probabilityScale } from './evaluation'

describe('outcomeOf', () => {
  it.each([
    [338.36, 'gain'],
    [0.01, 'gain'],
    [-3306.21, 'loss'],
    [-0.01, 'loss'],
    [0, 'even'],
  ] as const)('calls %d a %s', (amount, outcome) => {
    expect(outcomeOf(amount)).toBe(outcome)
  })
})

describe('probabilityScale', () => {
  it.each([
    [[0.25, 0.25, 0.1875], [0, 0.1, 0.2, 0.3], 0.3],
    [[0.1, 0.15], [0, 0.05, 0.1, 0.15, 0.2], 0.2],
    [[0.6, 0.4], [0, 0.25, 0.5, 0.75], 0.75],
  ])('chooses round steps for %j', (probabilities, ticks, top) => {
    expect(probabilityScale(probabilities)).toEqual({ ticks, top })
  })

  it('never shows more than 100 %, but leaves room for the label above a certain result', () => {
    expect(probabilityScale([0, 1])).toEqual({ ticks: [0, 0.25, 0.5, 0.75, 1], top: 1.1 })
  })

  it('always leaves room above the highest bar', () => {
    for (let max = 0.05; max <= 1; max += 0.01) {
      const { ticks, top } = probabilityScale([max])
      expect(top).toBeGreaterThanOrEqual(max * 1.1)
      expect(ticks.length).toBeLessThanOrEqual(7)
    }
  })
})

describe('chartLabels', () => {
  const indexes = (probabilities: number[], slotWidth: number, active?: number) =>
    chartLabels(probabilities, slotWidth, active).map((label) => label.index)

  it('labels every bar when each has enough room', () => {
    expect(indexes([0.25, 0.25, 0.5], 50)).toEqual([0, 1, 2])
  })

  it('otherwise labels the first highest and the last bar', () => {
    expect(indexes([0.1, 0.3, 0.3, 0.1, 0.1, 0.1], 49)).toEqual([1, 5])
  })

  it('needs only one label when the last bar is the highest', () => {
    expect(indexes([0.1, 0.1, 0.8], 30)).toEqual([2])
  })

  it('adds the bar that is pointed at', () => {
    expect(indexes([0.3, 0.2, 0.2, 0.1, 0.1, 0.1], 40, 3)).toEqual([0, 3, 5])
  })

  it('leaves out labels that would overlap, the one pointed at wins', () => {
    const probabilities = Array.from({ length: 16 }, (_, wins) => (wins === 14 ? 0.3 : 0.05))
    expect(indexes(probabilities, 20)).toEqual([14])
    expect(indexes(probabilities, 20, 15)).toEqual([15])
    expect(indexes(probabilities, 20, 3)).toEqual([3, 14])
  })

  it('centers labels above their bar, but keeps them inside the chart', () => {
    expect(chartLabels([0.5, 0.5], 100)).toEqual([
      { index: 0, center: 50 },
      { index: 1, center: 150 },
    ])
    const labels = chartLabels([0.9, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0.1], 14)
    expect(labels.map((label) => label.center)).toEqual([25, 14 * 16 - 25])
  })
})

describe('axisLabelStep', () => {
  it.each([
    [66, 1],
    [32, 1],
    [22, 1],
    [14, 2],
    [10, 3],
  ])('with %d px per bar it labels every %d. win count', (slotWidth, step) => {
    expect(axisLabelStep(slotWidth)).toBe(step)
  })

  it('labels only the last win count before the chart was measured', () => {
    expect(axisLabelStep(0)).toBe(Infinity)
  })
})
