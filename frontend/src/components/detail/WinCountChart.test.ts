import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { Locale } from '@/domain/locale'
import { render } from '@/test/render'
import WinCountChart from './WinCountChart.vue'

const size = { width: 560, height: 340 }

// happy-dom berechnet kein Layout, die Größe des Graphen muss deshalb vorgegeben werden.
vi.mock('@vueuse/core', async (importOriginal) => {
  const { ref } = await import('vue')
  return {
    ...(await importOriginal<object>()),
    useElementSize: () => ({ width: ref(size.width), height: ref(size.height) }),
  }
})

const show = (probabilities: number[], locale: Locale = 'de', winProbability = 0.5) =>
  render(WinCountChart, {
    props: {
      probabilities: probabilities.map((probability, wins) => ({ wins, probability })),
      winProbability,
      isStale: false,
    },
    locale,
  })
const texts = (container: HTMLElement, selector: string) =>
  [...container.querySelectorAll(selector)].map((element) =>
    element.textContent.replaceAll('\u00a0', ' ').trim(),
  )
const PREMIER_DRAFT = [0.125, 0.1875, 0.1875, 0.15625, 0.117188, 0.082031, 0.054688, 0.089844]

describe('WinCountChart', () => {
  beforeEach(() => {
    size.width = 560
  })
  afterEach(() => {
    vi.clearAllMocks()
  })

  it('draws a labelled bar for every win count', () => {
    const { container } = show(PREMIER_DRAFT)
    expect(container.querySelectorAll('rect')).toHaveLength(8)
    expect(texts(container, '[data-part=value]')).toEqual([
      '12,5 %',
      '18,8 %',
      '18,8 %',
      '15,6 %',
      '11,7 %',
      '8,2 %',
      '5,5 %',
      '9,0 %',
    ])
    expect(texts(container, '[data-part=tick]')).toEqual([
      '0 %',
      '5 %',
      '10 %',
      '15 %',
      '20 %',
      '25 %',
    ])
    expect(texts(container, '[data-part=wins]')).toEqual(['0', '1', '2', '3', '4', '5', '6', '7'])
  })

  it('makes the height of a bar proportional to its probability', () => {
    const { container } = show([0.5, 0.25, 0.25])
    const [first, second] = [...container.querySelectorAll('rect')].map(
      (bar) => size.height - Number(bar.getAttribute('y')),
    )
    expect(first).toBeCloseTo(2 * (second ?? 0))
  })

  it('is hidden from screen readers and points to the table instead', () => {
    const { container } = show(PREMIER_DRAFT)
    for (const element of container.querySelectorAll('svg, [data-part]')) {
      expect(element.closest('[aria-hidden="true"]')).not.toBeNull()
    }
    expect(container).toHaveTextContent(/stehen in der Tabelle/)
    expect(container).toHaveTextContent(/bei 50 % Winrate/)
  })

  it('labels only the highest and the last bar when there is little room', async () => {
    size.width = 250
    const { container, user } = show(PREMIER_DRAFT)
    expect(texts(container, '[data-part=value]')).toEqual(['18,8 %', '9,0 %'])

    const columns = container.querySelectorAll('[data-part=column]')
    await user.hover(columns[4] as Element)
    expect(texts(container, '[data-part=value]')).toEqual(['18,8 %', '11,7 %', '9,0 %'])
    await user.unhover(columns[4] as Element)
    expect(texts(container, '[data-part=value]')).toEqual(['18,8 %', '9,0 %'])
  })

  it('keeps the value of a tapped bar', async () => {
    size.width = 250
    const { container, user } = show(PREMIER_DRAFT)
    const column = container.querySelectorAll('[data-part=column]')[4] as Element
    await user.pointer([{ keys: '[TouchA]', target: column }])
    expect(texts(container, '[data-part=value]')).toContain('11,7 %')
  })

  it('labels every second win count when it gets narrow, always including the last', () => {
    size.width = 224
    const { container } = show(Array.from({ length: 16 }, () => 0.0625))
    expect(container.querySelectorAll('rect')).toHaveLength(16)
    expect(texts(container, '[data-part=wins]')).toEqual([
      '1',
      '3',
      '5',
      '7',
      '9',
      '11',
      '13',
      '15',
    ])
  })

  it('has no overlapping labels before it was measured', () => {
    size.width = 0
    const { container } = show(PREMIER_DRAFT)
    expect(texts(container, '[data-part=wins]')).toEqual(['7'])
    expect(texts(container, '[data-part=value]')).toHaveLength(1)
  })

  it('can show a certain result', () => {
    const { container } = show([0, 1], 'en', 1)
    const bars = [...container.querySelectorAll('rect')]
    expect(bars).toHaveLength(1)
    expect(Number(bars[0]?.getAttribute('y'))).toBeGreaterThan(20)
    expect(texts(container, '[data-part=value]')).toEqual(['0.0%', '100.0%'])
    expect(texts(container, '[data-part=tick]').at(-1)).toBe('100%')
  })
})
