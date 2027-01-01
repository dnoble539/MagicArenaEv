import { screen } from '@testing-library/dom'
import { describe, expect, it, vi } from 'vitest'
import { render } from '@/test/render'
import LanguageSwitch from './LanguageSwitch.vue'
import MoneyAmount from './MoneyAmount.vue'
import PageHeading from './PageHeading.vue'
import RecordCount from './RecordCount.vue'
import RetryNote from './RetryNote.vue'
import StatusNote from './StatusNote.vue'

describe('MoneyAmount', () => {
  it.each([
    ['GEMS', '1.500Gems'],
    ['GOLD', '1.500Gold'],
    ['EURO', '1.500€'],
    ['DOLLAR', '1.500$'],
  ] as const)('shows %s with a symbol that screen readers can read', (currency, text) => {
    const { container } = render(MoneyAmount, { props: { money: { amount: 1500, currency } } })
    expect(container.textContent.replaceAll(/\s/g, '')).toBe(text)
  })

  it('can show the sign', () => {
    const { container } = render(MoneyAmount, {
      props: { money: { amount: 2.5, currency: 'EURO' }, signed: true },
    })
    expect(container).toHaveTextContent('+2,50')
  })
})

describe('RecordCount', () => {
  it('shows the number and hides the dots from screen readers', () => {
    const { container } = render(RecordCount, { props: { count: 3, kind: 'win' } })
    expect(container).toHaveTextContent('3')
    expect(container.querySelectorAll('[aria-hidden="true"] svg')).toHaveLength(3)
  })
})

describe('PageHeading', () => {
  it('is a focusable heading and sets the document title', () => {
    render(PageHeading, { props: { text: 'Event anlegen' } })
    expect(screen.getByRole('heading', { level: 1, name: 'Event anlegen' })).toHaveAttribute(
      'tabindex',
      '-1',
    )
    expect(document.title).toBe('Event anlegen – Magic Arena EV')
  })

  it('updates the document title', async () => {
    const { wrapper } = render(PageHeading, { props: { text: 'Event wird geladen' } })
    await wrapper.setProps({ text: 'Premier Draft' })
    expect(document.title).toBe('Premier Draft – Magic Arena EV')
  })
})

describe('StatusNote', () => {
  it('shows title, text and action', () => {
    render(StatusNote, {
      props: { tone: 'warning', title: 'Achtung' },
      slots: { default: 'Kein Kurs', action: '<button>Los</button>' },
    })
    expect(screen.getByText('Achtung')).toBeVisible()
    expect(screen.getByText('Kein Kurs')).toBeVisible()
    expect(screen.getByRole('button', { name: 'Los' })).toBeVisible()
  })
})

describe('RetryNote', () => {
  it('asks for a retry once per click, but not while one is running', async () => {
    const onRetry = vi.fn()
    const { user, wrapper } = render(RetryNote, {
      props: { title: 'Fehler', text: 'Später', loading: false, onRetry },
    })
    const button = screen.getByRole('button', { name: 'Erneut versuchen' })
    await user.click(button)
    expect(onRetry).toHaveBeenCalledTimes(1)

    await wrapper.setProps({ loading: true })
    expect(button).toHaveFocus()
    expect(button).toHaveAttribute('aria-disabled', 'true')
    expect(button).toBeEnabled()
    await user.click(button)
    expect(onRetry).toHaveBeenCalledTimes(1)
  })
})

describe('LanguageSwitch', () => {
  it('switches the language and marks the current one', async () => {
    const { user } = render(LanguageSwitch)
    expect(screen.getByRole('group', { name: 'Sprache' })).toBeVisible()
    expect(screen.getByRole('button', { name: 'DE Deutsch' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    await user.click(screen.getByRole('button', { name: 'EN English' }))
    expect(screen.getByRole('group', { name: 'Language' })).toBeVisible()
    expect(screen.getByRole('button', { name: 'EN English' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    expect(document.documentElement.lang).toBe('en')
  })
})
