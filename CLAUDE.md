# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

Windows: use `gradlew.bat`. Bash/git-bash: use `./gradlew`.

- Build (inkl. Tests, ArchUnit, JaCoCo-Coverage-Check >= 80 %): `gradlew.bat build`
- Run all tests: `gradlew.bat test`
- Run a single test method: `gradlew.bat test --tests "magic.MagicEventTest.calculateLikeliHoodPerWinForGivenGameWinPercentage"`
- Run the app: `gradlew.bat bootRun` (main class `com.stats.magicarena.MagicArenaApplication`)

Requires a JDK 21 (Gradle toolchain, auto-detected from `~/.jdks/` etc.). The Gradle daemon
itself also runs on JDK 21 via `gradle/gradle-daemon-jvm.properties`, so a
JAVA_HOME pointing to an older JDK does not matter.

Test reports land in `build/reports/tests/test/index.html`, coverage in
`build/reports/jacoco/test/html/index.html`.

## External dependency: probability-math (MathLib)

The probability engine (`math` package) lives in the separate `probability-math`
GitHub repo (published as `MathLib`) and is consumed via
[JitPack](https://jitpack.io) as `com.github.dnoble539:MathLib:v1.1.0` (see
`maven { url 'https://jitpack.io' }` in `repositories` and the `implementation`
line in `build.gradle`). JitPack builds the tagged commit on demand — no sibling
checkout or local publish is required. To pick up a new library release, bump
the version string in the `implementation` line to the new git tag from the
`probability-math` repo.

`math.Probability`, `math.MathFunctions.sum`, and
`math.StochasticFunctions.probabilityForMHitsInNTries` are the entry points used
here. Do not vendor a copy of that code back into this repo.

## Architecture

Expected-value calculator for Magic: The Gathering Arena events (drafts / arena
directs). All arithmetic uses `BigDecimal`/`MathContext.DECIMAL32` — don't switch
to `double`.

- **`magic`**
  - `MagicEvent` is the base class: given `maxWins`/`maxLosses` and a per-win-count
    `priceStructure` (`Map<Integer, Set<EventPrice>>`), it derives the full
    win-count probability distribution
    (`calculateLikeliHoodPerWinForGivenGameWinPercentage`) and the expected net
    winnings (`calculateWinningForGivenPercentage`) for a given per-game win
    probability.
  - Concrete events (`PremierDraft`, `PioneerEvent`, `MH3ArenaDirect`,
    `NeonDynestyArenaDirect`, `SecretsOfStrixhavenArenaDirect`,
    `LimitedChampionShip`) are `MagicEvent` subclasses that just hardcode entry
    cost and the prize table for that event.
  - `EventPrice` is the abstraction for a prize slot: `CashPrice` wraps a flat
    `CashAmount`; `PriceEvent` (itself a `MagicEvent`) lets a prize be "entry into
    another event," recursively valuing it via
    `calculateWinningForGivenPercentage` at an assumed win rate — this is how
    `LimitedChampionShip`'s day-2 payout is modeled via `LimitedChampionShipDay2`.
  - `Application.main` runs a `LimitedChampionShip` EV calculation.

- **`finance`** — small currency support used only by `magic`. `Currency` is a
  fixed enum (DOLLAR, GEMS, GOLD, EURO); `ExchangeRateTable` is a static
  hardcoded lookup of rate pairs; `CashAmount` is a `record` (amount + currency)
  with a currency-converting `minus`.

`Application.java` lives in the default (unnamed) package at
`src/main/java/Application.java`, unlike the namespaced `magic`/`finance` code.

## Migration zu Spring Boot (Zielbild, im Interview festgelegt)

Der Abschnitt „Architecture“ oben beschreibt den Ist-Zustand. Neuer Code folgt
dem hier beschriebenen Zielbild; die Migration erfolgt schrittweise (siehe Plan).

### Technologien

- Spring Boot (aktuelle stabile Version), Java 21, Gradle mit Groovy DSL
  (bestehendes Setup behalten).
- PostgreSQL als Datenbank, lokal über `docker-compose.yml`. Tests laufen gegen H2.
- Spring Data JPA für den Datenzugriff.
- Liquibase für Schema-Migrationen und Startdaten (kein `ddl-auto`).
- springdoc-openapi (Swagger-UI) zur API-Dokumentation.
- Bean Validation für Eingaben, Fehlerantworten als `ProblemDetail` (RFC 7807).
- Vorerst **keine Authentifizierung**. Später kommt Keycloak o. Ä. hinzu
  (spätestens mit einem Frontend), deshalb nichts verbauen, was das erschwert.
- MathLib (JitPack) bleibt die Abhängigkeit für die Wahrscheinlichkeitsrechnung.

### Architektur: Onion / DDD

Basis-Package `com.stats.magicarena`, Abhängigkeiten zeigen nur nach innen:

- `domain` (Kern, keine Spring/JPA-Abhängigkeiten): Event-Modell, Preise,
  Berechnungslogik, `CashAmount`/`Currency`, Ports (Interfaces), u. a.
  `ExchangeRateProvider`.
- `application`: Use-Case-Services, orchestrieren Domain und Ports.
- `infrastructure`: JPA-Entities, Spring-Data-Repositories, Adapter-
  Implementierungen der Domain-Ports, Mapping Entity ↔ Domain.
- `api`: REST-Controller, Request/Response-DTOs, Exception-Handler.

Regeln:
- Die Fachlogik liegt ausschließlich in `domain`. Controller und Services
  enthalten keine Berechnungen.
- Die Schichtregeln werden durch **ArchUnit-Tests** abgesichert.
- SOLID-Prinzipien einhalten, wo es möglich ist. Code-Duplikation gering halten.
- Keine Kommentare, wenn sie nicht nötig sind. Komplizierte Fachlichkeit wird in
  README-Dateien erklärt.

### Fachliches Modell

- Ein **Event** hat `name`, `maxWins`, `maxLosses`, Startgebühr (`CashAmount`)
  und eine Preisstruktur: pro Siegzahl (0..maxWins) eine Menge von Preisen.
- Es gibt zwei Arten von Preisen:
  - **Geldpreis**: Betrag + Währung.
  - **Preis-Event**: Die Teilnahme an einem anderen Event (z. B. Limited
    Championship Tag 2, das als eigenes Event angelegt wird).
- **Persistenz:** Die Entity eines Preis-Events speichert nur die Referenz
  (ID) auf das andere Event, ohne Gewinnwahrscheinlichkeit.
- **Domäne:** Ein Domain-Objekt ist aufgebaut wie das heutige `MagicEvent` bzw.
  `PriceEvent` und stellt im Kern eine Funktion
  *Gewinnwahrscheinlichkeit → Geldbetrag* bereit. Erst beim Bewerten wird die
  Wahrscheinlichkeit gebunden.
- **Wechselkurse:** Sie sind über das Domain-Interface `ExchangeRateProvider`
  abgekapselt, damit später andere Kursquellen eingesetzt werden können.
  Die erste Implementierung liest die Kurse aus einer DB-Tabelle, die per
  Liquibase mit den bisherigen Werten befüllt wird. Es gibt vorerst keinen
  Endpunkt für Wechselkurse.
- **Startdaten (Liquibase):** PremierDraft, LimitedChampionShip + Day2,
  SecretsOfStrixhavenArenaDirect, PioneerEvent. Die übrigen fest kodierten
  Event-Klassen (MH3ArenaDirect, NeonDynestyArenaDirect) entfallen.

### REST-API

- `POST /api/events` legt ein Event an (inkl. Preisstruktur und Referenzen auf
  Preis-Events).
- `GET /api/events` und `GET /api/events/{id}` lesen Events.
- Es gibt vorerst kein Ändern oder Löschen.
- Für die Berechnung gibt es einen Endpunkt für ein Event und eine
  Gewinnwahrscheinlichkeit. Er liefert die Wahrscheinlichkeitsverteilung der
  Siegzahlen und den Erwartungswert (Nettogewinn). Verschachtelte Preis-Events
  werden standardmäßig mit der angefragten Wahrscheinlichkeit bewertet. Pro
  Preis-Event lässt sich optional eine eigene Wahrscheinlichkeit übergeben.
  Vorschlag dafür: `POST /api/events/{id}/calculations` mit dem Body
  `{ "winProbability": 0.57, "prizeEventWinProbabilities": { "<eventId>": 0.5 } }`.
- Wahrscheinlichkeiten werden validiert (0..1), Fehler kommen als `ProblemDetail`.

### Qualitätsanforderungen

- **TDD:** Tests werden vor dem Produktivcode geschrieben.
- Unit-Tests für die Domänenlogik, ohne Spring.
- Integrationstests für REST + DB (`@SpringBootTest` + MockMvc gegen H2,
  Liquibase-Changesets laufen mit).
- Zusätzlich Integrationstests für Services, deren DB-Abfragen nicht trivial
  sind.
- ArchUnit-Tests für die Schichtregeln.
- JaCoCo erzwingt im Build mindestens **80 % Line-Coverage**.
- Alle Arithmetik bleibt `BigDecimal` (siehe oben).

### Vorgehen / Git

- Die Arbeit läuft auf dem Feature-Branch `feature/spring-boot`, mit einem
  Commit pro Planschritt nach Rücksprache.
- Migrationsplan:
  1. Spring-Boot-Grundgerüst (Plugin, Starter, `@SpringBootApplication`,
     JaCoCo, ArchUnit-Setup). Die bestehenden Tests bleiben grün.
  2. Package-Umbau auf `com.stats.magicarena.{domain,application,infrastructure,api}`,
     Domain-Modell umbauen (Preis-Event als Funktion Wahrscheinlichkeit → Betrag,
     `ExchangeRateProvider`-Port).
  3. PostgreSQL/H2-Konfiguration, `docker-compose.yml`, Liquibase-Schema
     (Events, Preise, Wechselkurse).
  4. JPA-Entities, Repositories, Mapping auf die Domain,
     `ExchangeRateProvider`-Implementierung auf DB-Basis.
  5. REST: Events anlegen und lesen.
  6. REST: Berechnungsendpunkt inkl. Wahrscheinlichkeiten pro Preis-Event.
  7. Startdaten per Liquibase, übrige Event-Klassen und das alte `Application.main`
     entfernen, OpenAPI, ProblemDetail, README für die Fachlichkeit
     (Berechnung der Verteilung, Preis-Events).
