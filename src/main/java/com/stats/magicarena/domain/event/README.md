# Fachlogik: Erwartungswert von Arena-Events

## Ablauf eines Events

Ein Event (`MagicEvent`) endet, sobald man `maxWins` Siege **oder** `maxLosses`
Niederlagen erreicht hat. Angenommen wird, dass jedes Spiel unabhängig mit
derselben Gewinnwahrscheinlichkeit `p` gewonnen wird (`q = 1 − p`).

## Verteilung der Siegzahlen

`MagicEvent.winCountProbabilities(p)` liefert für jede Siegzahl `n` die
Wahrscheinlichkeit, das Event mit genau `n` Siegen zu beenden. Mit
`W = maxWins` und `L = maxLosses`:

| Siege `n`     | Wie das Event endet                                                                                               | Wahrscheinlichkeit                                    |
|---------------|-------------------------------------------------------------------------------------------------------------------|-------------------------------------------------------|
| `0`           | `L` Niederlagen in Folge                                                                                          | `q^L`                                                 |
| `0 < n < W`   | mit der `L`-ten Niederlage; davor `n` Siege und `L − 1` Niederlagen in beliebiger Reihenfolge                     | `C(n + L − 1, n) · p^n · q^(L − 1) · q`               |
| `W`           | mit dem `W`-ten Sieg; davor `W − 1` Siege und `l` Niederlagen (`0 ≤ l ≤ L − 1`) in beliebiger Reihenfolge          | `Σ_{l=0}^{L−1} C(W − 1 + l, W − 1) · p^(W − 1) · q^l · p` |

`C(n, k)` ist der Binomialkoeffizient. Der letzte Faktor (`· q` bzw. `· p`) ist
das Spiel, das das Event beendet. Die Werte summieren sich zu 1.

Beispiel Premier Draft (`W = 7`, `L = 3`) bei `p = 0,5`: `P(0) = 0,125`,
`P(1) = P(2) = 0,1875`, …, `P(7) = 0,08984375`.

## Erwartungswert

`MagicEvent.evaluate(...)` liefert eine `EventEvaluation`:

- **Erwarteter Preiswert** `E = Σ_n P(n) · Wert(Preise bei n Siegen)`.
  Mehrere Preise einer Siegzahl werden addiert, eine Siegzahl ohne Eintrag
  bringt nichts.
- **Erwarteter Nettogewinn** `E − Startgebühr`.

Alle Beträge werden über den `ExchangeRateProvider` in die Währung der
Startgebühr umgerechnet. Es gibt keine automatischen Kehrkurse: Fehlt der Kurs
für ein Währungspaar, wirft die Umrechnung `ExchangeRateNotFoundException`.

## Preis-Events

Ein Preis kann die Teilnahme an einem anderen Event sein (`EventEntryPrize`,
z. B. Limited Championship → Limited Championship Day 2). Ihr Wert ist der
**erwartete Preiswert** des referenzierten Events – ohne dessen Startgebühr,
denn die Teilnahme ist gewonnen.

Bewertet wird das Preis-Event mit

- der Wahrscheinlichkeit, die `WinProbabilities` für seine `EventId` enthält,
- sonst mit der Standard-Wahrscheinlichkeit der Anfrage.

Das gilt rekursiv für verschachtelte Preis-Events; eine Wahrscheinlichkeit pro
`EventId` greift an jeder Stelle des Baums. Wahrscheinlichkeiten für IDs, die
keine Preis-Events des Events sind (`MagicEvent.prizeEventIds()`), werden mit
`UnknownPrizeEventException` abgelehnt, damit Tippfehler auffallen.

Die REST-API nimmt bisher nur eine Wahrscheinlichkeit entgegen, die für das
Event und alle Preis-Events gilt. Eigene Wahrscheinlichkeiten pro Preis-Event
kann nur die Domain.

Kreise (A → B → A) können nicht entstehen: Ein Preis-Event muss beim Anlegen
bereits existieren, und Events werden nicht geändert.

Beispiel Limited Championship (`W = 7`, `L = 2`, 5000 Gems Startgebühr; bei
7 Siegen 5500 Gems plus Teilnahme an Day 2 mit `W = 6`, `L = 2`):

| Wahrscheinlichkeit Tag 1 | Wahrscheinlichkeit Day 2 | Erwarteter Nettogewinn |
|--------------------------|--------------------------|------------------------|
| 0,57                     | 0,57 (Standard)          | +338,36 Gems           |
| 0,57                     | 0,5                      | −1477,14 Gems          |

## Preise je Siegzahl sind eine Menge

Die Preise einer Siegzahl sind ein `Set<Prize>`. Zwei identische Preise (z. B.
zweimal 100 Gems bei 7 Siegen) würden darin zu einem zusammenfallen; der
`EventService` lehnt solche Eingaben deshalb ab. `CashAmount` vergleicht Beträge
unabhängig von der Skala (`100` = `100.00`).

## Genauigkeit

Die Domain rechnet exakt mit `BigDecimal` (auch MathLib rundet nicht).
Gerundet wird erst bei der Ausgabe in der API: Beträge kaufmännisch auf 2,
Wahrscheinlichkeiten auf 6 Nachkommastellen.
