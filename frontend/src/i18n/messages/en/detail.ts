export default {
  loading: 'Loading event',
  loadFailed: 'The event could not be loaded',
  notFound: {
    title: 'Event not found',
    text: 'This event does not exist. The address may be incomplete.',
  },
  created: {
    title: 'Event saved',
    text: 'Enter your win rate to see whether it is worth it for you.',
  },
  notConvertible: {
    title: 'This event cannot be evaluated',
    currencies:
      'The entry fee is in {entryFee}, at least one prize in {prizes}. There is no exchange rate for that. | The entry fee is in {entryFee}, but there are also prizes in {prizes}. Not all of these currencies have an exchange rate.',
    unknown: 'At least one of the currencies involved has no exchange rate.',
  },
  winRate: {
    label: 'Your win rate per game',
    help: '0 to 100%. Press Enter or leave the field to recalculate.',
    invalid: 'Number from 0 to 100 with at most one decimal place',
  },
  atWinRate: 'with a win rate of {rate}',
  calculating: 'Calculating the result',
  recalculating: 'Calculating …',
  calculationFailed: 'The result could not be calculated',
  recalculationFailed: 'The new win rate could not be calculated',
  previousResult: 'You still see the result for {rate}.',
  expectedValue: {
    title: 'Expected value (EV)',
    perEntry: 'per entry with a win rate of {rate}',
    prizeValue: 'Expected prize value',
    announcement: 'Expected value with a win rate of {rate}: {amount} {currency}, {outcome}',
  },
  outcome: {
    gain: 'a gain on average',
    loss: 'a loss on average',
    even: 'neither a gain nor a loss on average',
  },
  chart: {
    title: 'Probability per win count',
    seeTable: 'The values of the chart are in the table “Prizes and probabilities”.',
  },
  wins: 'Wins',
  probability: 'Probability',
  prizes: 'Prizes',
  prizesAndProbabilities: 'Prizes and probabilities',
}
