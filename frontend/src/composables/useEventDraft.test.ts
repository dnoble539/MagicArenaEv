import { nextTick } from 'vue'
import { describe, expect, it } from 'vitest'
import { visiblePrizes } from '@/domain/eventDraft'
import { useAppI18n } from '@/i18n/useAppI18n'
import { withSetup } from '@/test/render'
import { useEventDraft } from './useEventDraft'

const setup = (locale: 'de' | 'en' = 'de') =>
  withSetup(() => ({ ...useEventDraft(), locale: useAppI18n().locale }), { locale })

describe('useEventDraft', () => {
  it('does not show errors before a field was left', () => {
    const form = setup()
    expect(form.errorOf('name')).toBeUndefined()
    form.leave('name')
    expect(form.errorOf('name')).toBe('Gib einen Namen ein.')
    expect(form.errorOf('entryFee')).toBeUndefined()
  })

  it('removes an error as soon as the value is valid, without showing new ones while typing', async () => {
    const form = setup()
    form.setMaxWins('')
    form.leave('maxWins')
    expect(form.errorOf('maxWins')).toBe('Ganze Zahl von 1 bis 15')
    form.setMaxWins('5')
    await nextTick()
    expect(form.errorOf('maxWins')).toBeUndefined()
    form.setMaxWins('50')
    await nextTick()
    expect(form.errorOf('maxWins')).toBeUndefined()
    form.leave('maxWins')
    expect(form.errorOf('maxWins')).toBe('Ganze Zahl von 1 bis 15')
  })

  it('writes the numbers in a message in the language of the page', () => {
    const form = setup()
    form.update({ entryFee: { amount: '1000000000', currency: 'GEMS' } })
    form.leave('entryFee')
    expect(form.errorOf('entryFee')).toBe('Höchstens 999.999.999.')
  })

  it('shows all errors at once and counts them', () => {
    const form = setup()
    form.addPrize(3, 'CASH')
    expect(form.validate()).toBe(false)
    expect(form.errorCount.value).toBe(3)
    expect(form.errorOf('entryFee')).toBe('Gib einen Betrag ab 0 ein.')
  })

  it('reformats an amount when its field is left', () => {
    const form = setup()
    form.update({ entryFee: { amount: '1500', currency: 'GEMS' } })
    form.leave('entryFee')
    expect(form.draft.value.entryFee.amount).toBe('1.500')

    const field = form.addPrize(0, 'CASH')
    const [prize] = form.draft.value.prizes[0] ?? []
    if (prize?.type !== 'CASH') throw new Error('Kein Geldpreis')
    form.updatePrize({ ...prize, amount: '2,5' })
    form.leave(field)
    expect(form.draft.value.prizes[0]).toMatchObject([{ amount: '2,50' }])
  })

  it('keeps values when the language changes', () => {
    const form = setup()
    form.update({ entryFee: { amount: '1.500', currency: 'GEMS' } })
    form.locale.value = 'en'
    expect(form.draft.value.entryFee.amount).toBe('1,500')
    expect(form.toNewEvent().entryFee.amount).toBe(1500)
  })

  it('translates errors that are already shown', () => {
    const form = setup()
    form.leave('name')
    form.locale.value = 'en'
    expect(form.errorOf('name')).toBe('Enter a name.')
  })

  it('gives a new cash prize the currency chosen last', () => {
    const form = setup()
    form.addPrize(0, 'CASH')
    form.update({ entryFee: { amount: '', currency: 'GOLD' } })
    form.addPrize(1, 'CASH')
    const [prize] = form.draft.value.prizes[1] ?? []
    if (prize?.type !== 'CASH') throw new Error('Kein Geldpreis')
    form.updatePrize({ ...prize, currency: 'EURO' })
    form.updatePrize({ ...prize, currency: 'EURO', amount: '5' })
    form.addPrize(2, 'CASH')
    expect(form.draft.value.prizes.slice(0, 3)).toMatchObject([
      [{ currency: 'GEMS' }],
      [{ currency: 'EURO' }],
      [{ currency: 'EURO' }],
    ])
  })

  it('shows a duplicate at the second prize even if the first one was edited last', () => {
    const form = setup()
    const first = form.addPrize(2, 'CASH')
    const second = form.addPrize(2, 'CASH')
    for (const prize of form.draft.value.prizes[2] ?? []) {
      if (prize.type === 'CASH') form.updatePrize({ ...prize, amount: '100' })
    }
    form.leave(first)
    expect(form.errorOf(first)).toBeUndefined()
    expect(form.errorOf(second)).toBe('Diesen Preis gibt es hier schon.')
  })

  it('shows a duplicate as soon as the chosen currency makes it one', () => {
    const form = setup()
    const first = form.addPrize(2, 'CASH')
    const second = form.addPrize(2, 'CASH')
    const [a, b] = form.draft.value.prizes[2] ?? []
    if (a?.type !== 'CASH' || b?.type !== 'CASH') throw new Error('Keine Geldpreise')
    form.updatePrize({ ...a, amount: '100' })
    form.updatePrize({ ...b, amount: '100', currency: 'EURO' })
    form.leave(second)
    expect(form.errorOf(second)).toBeUndefined()
    form.updatePrize({ ...b, amount: '100', currency: 'GEMS' })
    expect(form.errorOf(second)).toBe('Diesen Preis gibt es hier schon.')
    expect(form.errorOf(first)).toBeUndefined()
  })

  it('shows a duplicate as soon as the chosen event makes it one', () => {
    const form = setup()
    form.addPrize(2, 'EVENT_ENTRY')
    const second = form.addPrize(2, 'EVENT_ENTRY')
    for (const prize of form.draft.value.prizes[2] ?? []) {
      if (prize.type === 'EVENT_ENTRY') form.updatePrize({ ...prize, eventId: 4 })
    }
    expect(form.errorOf(second)).toBe('Diesen Preis gibt es hier schon.')
  })

  it('keeps showing an error after its row was hidden for a moment', async () => {
    const form = setup()
    const prize = form.addPrize(5, 'CASH')
    form.leave(prize)
    form.setMaxWins('1')
    await nextTick()
    expect(form.errorCount.value).toBe(0)
    form.setMaxWins('12')
    await nextTick()
    expect(form.errorOf(prize)).toBe('Gib einen Betrag größer als 0 ein.')
  })

  it('removes a single prize', () => {
    const form = setup()
    form.addPrize(2, 'CASH')
    form.addPrize(2, 'EVENT_ENTRY')
    form.removePrize(form.draft.value.prizes[2]?.[0]?.id ?? -1)
    expect(visiblePrizes(form.draft.value).flat()).toMatchObject([{ type: 'EVENT_ENTRY' }])
  })

  it('knows whether anything was changed', () => {
    const form = setup()
    expect(form.isChanged.value).toBe(false)
    form.setMaxWins('5')
    expect(form.isChanged.value).toBe(true)
    form.setMaxWins('7')
    expect(form.isChanged.value).toBe(false)
    form.addPrize(0, 'CASH')
    expect(form.isChanged.value).toBe(true)
  })

  it('treats a taken name as an error until the name changes', async () => {
    const form = setup()
    form.update({ name: 'Premier Draft ', entryFee: { amount: '0', currency: 'GEMS' } })
    form.rejectName('Premier Draft')
    expect(form.errorOf('name')).toBe('Ein Event mit diesem Namen gibt es schon.')
    form.update({ name: 'Premier Draft 2' })
    await nextTick()
    expect(form.errorOf('name')).toBeUndefined()
    form.update({ name: 'Premier Draft' })
    expect(form.validate()).toBe(false)
    expect(form.errorCount.value).toBe(1)
  })
})
