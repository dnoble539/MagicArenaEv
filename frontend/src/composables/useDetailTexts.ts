import { computed } from 'vue'
import { outcomeOf } from '@/domain/evaluation'
import { foreignCurrencies } from '@/domain/events'
import type { Currency } from '@/domain/events'
import { useAppI18n } from '@/i18n/useAppI18n'
import { useFormat } from '@/i18n/useFormat'
import type { useEventDetail } from './useEventDetail'

type EventDetail = Pick<ReturnType<typeof useEventDetail>, 'event' | 'evaluation' | 'phase'>

/** Meldungen der Detailseite. Was zu sehen ist und was angesagt wird, hat denselben Wortlaut. */
export function useDetailTexts({ event, evaluation, phase }: EventDetail) {
  const { t } = useAppI18n()
  const format = useFormat()
  const currencyName = (currency: Currency) => t(`common.currency.${currency}`)

  const calculationFailure = computed(() => {
    const unavailable = t('common.serverUnavailable')
    if (!evaluation.value) return { title: t('detail.calculationFailed'), text: unavailable }
    const rate = format.winRate(evaluation.value.winProbability)
    return {
      title: t('detail.recalculationFailed'),
      text: `${unavailable} ${t('detail.previousResult', { rate })}`,
    }
  })

  const notConvertibleText = computed(() => {
    if (!event.value) return ''
    const { entryFee, prizes } = event.value
    // Bei Preis-Events kann die Ursache tiefer liegen, dann wäre jede Nennung geraten.
    const cashPrizes = prizes.filter(({ type }) => type === 'CASH')
    const currencies = foreignCurrencies(entryFee.currency, cashPrizes, () => undefined)
    if (cashPrizes.length < prizes.length || currencies.length === 0) {
      return t('detail.notConvertible.unknown')
    }
    return t(
      'detail.notConvertible.currencies',
      {
        entryFee: currencyName(entryFee.currency),
        prizes: format.list(currencies.map(currencyName)),
      },
      currencies.length,
    )
  })

  const resultText = () => {
    if (!evaluation.value) return ''
    const { winProbability, expectedNetWinnings } = evaluation.value
    return t('detail.expectedValue.announcement', {
      rate: format.winRate(winProbability),
      amount: format.signedAmount(expectedNetWinnings.amount),
      currency: currencyName(expectedNetWinnings.currency),
      outcome: t(`detail.outcome.${outcomeOf(expectedNetWinnings.amount)}`),
    })
  }

  /** Ansage für Screenreader zum aktuellen Stand der Seite. */
  const phaseText = (): string => {
    switch (phase.value) {
      case 'loading':
        return t('detail.loading')
      case 'missing':
        return t('detail.notFound.title')
      case 'loadFailed':
        return `${t('detail.loadFailed')}. ${t('common.serverUnavailable')}`
      case 'calculating':
        return t('detail.calculating')
      case 'recalculating':
        return t('detail.recalculating')
      case 'calculationFailed':
        return `${calculationFailure.value.title}. ${calculationFailure.value.text}`
      case 'notConvertible':
        return `${t('detail.notConvertible.title')}. ${notConvertibleText.value}`
      case 'ready':
        return resultText()
    }
  }

  return { calculationFailure, notConvertibleText, phaseText }
}
