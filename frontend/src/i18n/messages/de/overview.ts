export default {
  title: 'Events',
  intro: 'Wähle ein Event, um Wahrscheinlichkeiten und Erwartungswert zu sehen.',
  loading: 'Events werden geladen',
  loaded: '{n} Event geladen | {n} Events geladen',
  // Mit weichen Trennzeichen, damit die Spalten am Handy schmal bleiben.
  columns: {
    name: 'Name',
    maxLosses: 'Max. Nieder\u00ADlagen',
    entryFee: 'Start\u00ADgebühr',
  },
  empty: {
    title: 'Noch kein Event angelegt',
    text: 'Lege dein erstes Event mit Startgebühr und Preisen an. Danach zeigt dir die Detailseite, ob es sich lohnt.',
  },
  failed: 'Die Events konnten nicht geladen werden',
}
