export default {
  loading: 'Event wird geladen',
  loadFailed: 'Das Event konnte nicht geladen werden',
  notFound: {
    title: 'Event nicht gefunden',
    text: 'Dieses Event gibt es nicht. Vielleicht ist die Adresse unvollständig.',
  },
  created: {
    title: 'Event gespeichert',
    text: 'Gib deine Winrate ein, um zu sehen, ob es sich für dich lohnt.',
  },
  notConvertible: {
    title: 'Dieses Event lässt sich nicht auswerten',
    currencies:
      'Die Startgebühr ist in {entryFee}, mindestens ein Preis in {prizes}. Dafür gibt es keinen Wechselkurs. | Die Startgebühr ist in {entryFee}, Preise gibt es auch in {prizes}. Nicht für jede dieser Währungen gibt es einen Wechselkurs.',
    unknown: 'Für mindestens eine der beteiligten Währungen gibt es keinen Wechselkurs.',
  },
  winRate: {
    label: 'Deine Winrate pro Spiel',
    help: '0 bis 100 %. Mit Enter oder beim Verlassen des Felds wird neu berechnet.',
    invalid: 'Zahl von 0 bis 100 mit höchstens einer Nachkommastelle',
  },
  atWinRate: 'bei {rate} Winrate',
  calculating: 'Ergebnis wird berechnet',
  recalculating: 'Wird berechnet …',
  calculationFailed: 'Das Ergebnis konnte nicht berechnet werden',
  recalculationFailed: 'Die neue Winrate konnte nicht berechnet werden',
  previousResult: 'Du siehst weiter das Ergebnis für {rate}.',
  expectedValue: {
    title: 'Erwartungswert (EV)',
    perEntry: 'pro Teilnahme bei {rate} Winrate',
    prizeValue: 'Erwarteter Preiswert',
    announcement: 'Erwartungswert bei {rate} Winrate: {amount} {currency}, {outcome}',
  },
  outcome: {
    gain: 'im Schnitt ein Gewinn',
    loss: 'im Schnitt ein Verlust',
    even: 'im Schnitt weder Gewinn noch Verlust',
  },
  chart: {
    title: 'Wahrscheinlichkeit je Siegzahl',
    seeTable: 'Die Werte des Diagramms stehen in der Tabelle „Preise und Wahrscheinlichkeiten“.',
  },
  wins: 'Siege',
  probability: 'Wahrschein\u00ADlichkeit',
  prizes: 'Preise',
  prizesAndProbabilities: 'Preise und Wahrscheinlichkeiten',
}
