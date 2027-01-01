# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

Windows: use `gradlew.bat`. Bash/git-bash: use `./gradlew`.

- Build (inkl. Tests, ArchUnit, JaCoCo-Coverage-Check >= 80 %): `gradlew.bat build`
- Run all tests: `gradlew.bat test`
- Run a single test method: `gradlew.bat test --tests "com.stats.magicarena.domain.event.MagicEventTest.evaluatePremierDraft"`
- Run the app: `gradlew.bat bootRun` (main class `com.stats.magicarena.MagicArenaApplication`).
  Needs PostgreSQL: `docker compose up -d` (DB/User/Passwort `magicarena`,
  überschreibbar per `DB_URL`, `DB_USERNAME`, `DB_PASSWORD`).

- Frontend (in `frontend/`, Node >= 26): `npm ci`, `npm run dev`, `npm run check`
  (Format, Lint, Typen, Tests mit Abdeckung >= 80 %, Build, Browsertests mit axe).
  Ein einzelner Test: `npx vitest run src/domain/events.test.ts`, im Browser
  `npx playwright test e2e/ui/detail.spec.ts`.
- Alles in Containern: `gradlew.bat bootJar`, dann
  `docker compose --profile app up -d --build`.

Tests laufen mit dem Profil `test` (in `build.gradle` gesetzt) gegen H2 im
PostgreSQL-Modus mit `DATABASE_TO_LOWER` (`src/test/resources/application-test.yml`).
Jeder Spring-Kontext bekommt per `${random.uuid}` eine eigene In-Memory-DB:
Liquibase sucht in H2 seine `DATABASECHANGELOG`-Tabelle grossgeschrieben und
würde sie mit `DATABASE_TO_LOWER` beim zweiten Start auf derselben DB nicht
finden (betrifft nur H2, nicht PostgreSQL). Bezeichner nie in Anführungszeichen
schreiben, sonst weichen H2 und PostgreSQL voneinander ab.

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

## Architecture (aktueller Stand)

Erwartungswert-Rechner für Magic: The Gathering Arena Events (Drafts / Arena
Directs). Alle Arithmetik nutzt `BigDecimal` — nicht auf `double` umstellen.

- **`com.stats.magicarena.domain.event`**
  - `MagicEvent` (record): `name`, `maxWins`, `maxLosses`, `entryFee` und
    `prizes` (`Map<Integer, Set<Prize>>`, fehlende Siegzahl = kein Preis).
    `winCountProbabilities(Probability)` liefert die Verteilung der Siegzahlen,
    `evaluate(WinProbabilities, ExchangeRateProvider)` die `EventEvaluation`
    (Verteilung, erwarteter Preiswert, Startgebühr, erwarteter Nettogewinn) in
    der Währung der Startgebühr.
  - `Prize` ist sealed: `CashPrize` (fester Betrag) und `EventEntryPrize`
    (Teilnahme an einem anderen Event, per `EventId` referenziert). Ein
    `EventEntryPrize` ist so viel wert wie der erwartete Preiswert (ohne
    Startgebühr) des referenzierten Events.
  - `WinProbabilities`: Standard-Gewinnwahrscheinlichkeit plus optionale
    Wahrscheinlichkeiten pro Preis-Event (`EventId`); fehlt eine, gilt der Standard.
    `evaluate` lehnt Wahrscheinlichkeiten für IDs ab, die nicht unter
    `prizeEventIds()` (rekursiv, inkl. verschachtelter Preis-Events) fallen
    (`UnknownPrizeEventException`).
  - Die Domain rechnet exakt (MathLib nutzt keinen `MathContext`); gerundet wird
    erst in der API.
  - Port `EventRepository` (`save`, `findById`, `findAll`, `existsByName`)
    arbeitet mit `StoredEvent(EventId, MagicEvent)`, da `MagicEvent` selbst keine
    ID trägt.
  - Event-Namen sind eindeutig: `DuplicateEventNameException` (Domain), geworfen
    vom Service (Vorabprüfung) und vom Repository-Adapter (Unique-Constraint,
    falls zwei Requests gleichzeitig denselben Namen anlegen).
  - Fachlich ungültige Werte werfen `InvalidEventException`.
  - Wertgleichheit: `MagicEvent` verwirft Siegzahlen mit leerer Preismenge,
    `CashAmount.equals` vergleicht Beträge per `compareTo` (Skala egal, z. B.
    `1500` = `1500.0000` aus der DB).
- **`com.stats.magicarena.domain.money`** — `Currency`, `CashAmount` (Arithmetik
  nur in gleicher Währung, explizite Umrechnung über `convertTo`), Port
  `ExchangeRateProvider` (`Optional<BigDecimal> rateFor(from, to)`); fehlt ein
  Kurs, wirft die Umrechnung `ExchangeRateNotFoundException`.
- **`com.stats.magicarena.infrastructure.persistence`** — alles package-private,
  nach außen sichtbar sind nur die Domain-Ports. `EventRepositoryAdapter` und
  `DatabaseExchangeRateProvider` implementieren die Ports. Entities mappen sich
  selbst (`from(domain)` / `toDomain(...)`); `PrizeEntity` speichert für
  Preis-Events nur `prizeEventId` (keine JPA-Assoziation), der Adapter lädt das
  referenzierte Event rekursiv nach. `findAll` holt Events samt Preisen per
  `@EntityGraph` in einer Abfrage. `save` nutzt `saveAndFlush` und übersetzt
  eine Verletzung von `uq_magic_event_name` (erkannt über den Constraint-Namen
  der Hibernate-`ConstraintViolationException`) in
  `DuplicateEventNameException`; andere Integritätsfehler werden durchgereicht.
  Integrationstests laufen gegen den Port mit
  `flush()`/`clear()` des `EntityManager`, damit wirklich aus der DB gelesen wird.
- **`com.stats.magicarena.application.event`** — `EventService` (Use Cases,
  Transaktionsgrenze). Übersetzt `CreateEventCommand`/`PrizeCommand` in die
  Domain: löst `EventId`-Referenzen auf Preis-Events über das Repository auf,
  lehnt doppelte Preise je Siegzahl ab (die Domain nutzt `Set<Prize>`, Duplikate
  gingen sonst still verloren) und prüft Namenseindeutigkeit vorab.
  `evaluate(EventId, WinProbabilities)` bewertet ein gespeichertes Event mit dem
  `ExchangeRateProvider`. Exception: `EventNotFoundException`.
- **`com.stats.magicarena.api`** — `event.EventController` und
  `event.EventEvaluationController` mit Request-/Response-Records, die selbst
  mappen (`toCommand()` / `from(...)`). `PrizeDto` ist sealed
  und per Jackson-`type` polymorph (`CASH`, `EVENT_ENTRY`). Bean Validation in
  DTOs und an Query-Parametern nur für Pflichtfelder und den Wertebereich von
  Wahrscheinlichkeiten (0..1, Typ-Invariante; MathLibs `Probability` prüft
  nur > 1, ohne Meldung);
  fachliche Regeln (z. B. `wins <= maxWins`) prüft allein die Domain.
  `Decimals` formatiert Zahlen: gespeicherte Werte nur normalisiert
  (`1500.0000` → `1500`), Berechnungsergebnisse kaufmännisch gerundet
  (Beträge 2, Wahrscheinlichkeiten 6 Nachkommastellen). `ApiExceptionHandler`
  liefert `ProblemDetail`: 400 (Bean Validation mit `errors`-Liste, unlesbares
  JSON, `InvalidEventException`, `UnknownPrizeEventException`), 404
  (`EventNotFoundException`), 409 (`DuplicateEventNameException`), 422
  (`ExchangeRateNotFoundException`). Test-Hilfsklasse `EventApi` kapselt die
  MockMvc-Aufrufe der Controller-Tests.
  OpenAPI per springdoc (`/v3/api-docs`, `/swagger-ui.html`):
  `ApiDocumentationConfiguration` setzt die API-Info, Controller tragen
  `@Operation` und `@ApiResponse` für alle Fehlercodes (`ApiDocumentationTest`
  prüft das).
- **Datenbank** — Schema ausschließlich über Liquibase
  (`src/main/resources/db/changelog`; Schema als YAML, Check-Constraints als
  `sql`-Change, da Liquibase Core kein `addCheckConstraint` kennt). Hibernate nur
  mit `ddl-auto: validate`. Tabellen: `magic_event` (Name eindeutig), `prize`
  (`type` = `CASH` mit `amount`/`currency` oder `EVENT_ENTRY` mit
  `prize_event_id`, per Check-Constraint erzwungen), `exchange_rate`
  (PK `from_currency`+`to_currency`, `rate > 0`).
- **Startdaten** — `002-seed-data.sql` (formatted SQL, ein Changeset pro Event,
  Referenzen per `SELECT id ... WHERE name = ...`). Sie laufen auch in den Tests:
  Test-Events dürfen daher nicht „Premier Draft“ usw. heißen, und Tests mit
  Wechselkursen nutzen Paare mit `GOLD`. `SeedDataTest` prüft, dass die
  Startdaten dieselben Ergebnisse liefern wie die früheren Event-Klassen
  (Referenzwerte aus dem Code von `f587b20` bei p = 0,57).
- **Fachliche Doku** — `src/main/java/com/stats/magicarena/domain/event/README.md`
  (Formeln der Verteilung, Erwartungswert, Preis-Events, Genauigkeit).
  Bei Änderungen an der Berechnung mitpflegen. Formeln als LaTeX in
  `math`-Codeblöcken schreiben, GitHub rendert sie.

## Frontend

Vue 3 + TypeScript + Nuxt UI in `frontend/`, eigener nginx-Container. Vor
Änderungen `docs/frontend/plan.md` (Anforderungen, Entscheidungen, Qualitätsregeln)
und `docs/frontend/design.md` (Farben, Maße, Ansagen, Fokus) lesen und mitpflegen.

- Schichten wie im Backend, per ESLint erzwungen: `pages → components →
  composables → api/domain`. `domain` kennt weder Vue noch HTTP noch Texte.
- Nuxt UI ohne Nuxt: Komponenten einzeln importieren
  (`@nuxt/ui/components/Button.vue`), Theme in `nuxt-ui.options.ts`. Überschreibt
  man dort Klassen, müssen es dieselben Varianten sein wie in der Vorgabe.
- Alle Texte in `src/i18n/messages/{de,en}`, beide Sprachen immer zusammen ändern.
- Serverfehler nach Statuscode übersetzen, nie nach dem Text der Antwort.
- Grenzen 15 Siege / 7 Niederlagen gelten nur im Frontend: Darüber rechnet die
  MathLib falsch (`Long`-Überlauf bei Fakultäten).
- `src/test/fixtures` sind echte Antworten des Backends. Ändert sich die API, neu
  aufnehmen und `src/api/schemas.ts` anpassen.
- `e2e/ui` prüft jeden Zustand im Browser gegen vorgegebene Antworten, `e2e/stack`
  den echten Stack.

## Migration zu Spring Boot (Zielbild, im Interview festgelegt)

Die Entscheidungen aus dem Interview. Die Migration (Plan unten) ist
abgeschlossen; neuer Code folgt weiterhin diesem Zielbild.

### Technologien

- Spring Boot (aktuelle stabile Version), Java 21, Gradle mit Groovy DSL
  (bestehendes Setup behalten).
- PostgreSQL als Datenbank, lokal über `docker-compose.yml`. Tests laufen gegen H2.
- Spring Data JPA für den Datenzugriff.
- Liquibase für Schema-Migrationen und Startdaten (kein `ddl-auto`).
- springdoc-openapi (Swagger-UI) zur API-Dokumentation.
- Bean Validation für Eingaben, Fehlerantworten als `ProblemDetail` (RFC 7807).
- Vorerst **keine Authentifizierung**. Später kommt Keycloak o. Ä. hinzu
  (spätestens, bevor die App im Netz erreichbar ist; bis dahin hängt alles nur an
  `127.0.0.1`), deshalb nichts verbauen, was das erschwert.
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
- Felder nach ihrem Typ benennen (`eventRepository`, `eventService`,
  `exchangeRateProvider`), nicht nach dem Inhalt (`events`, `rates`). Klassen, die
  ein Spring-Data-Repository hinter einem Domain-Port kapseln, nennen es
  `jpaRepository`.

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
  SecretsOfStrixhavenArenaDirect (7 Siege: 320 EURO, Stand `f587b20`),
  PioneerEvent. Die übrigen fest kodierten Event-Klassen (MH3ArenaDirect,
  NeonDynestyArenaDirect) entfallen.

### REST-API

- `POST /api/events` legt ein Event an (inkl. Preisstruktur und Referenzen auf
  Preis-Events) und antwortet mit 201 + `Location`. Ein Preis-Event muss bereits
  existieren, doppelte Preise je Siegzahl werden abgelehnt (400).
- `GET /api/events` und `GET /api/events/{id}` lesen Events.
- Es gibt vorerst kein Ändern oder Löschen.
- `GET /api/events/{id}/evaluation?winProbability=0.57` bewertet ein Event. Die
  Gewinnwahrscheinlichkeit gilt für jedes Spiel des Events und aller seiner
  (auch verschachtelten) Preis-Events. Antwort 200 mit `eventId`,
  `winProbability`, `winCountProbabilities` (`[{wins, probability}]`),
  `expectedPrizeValue`, `entryFee`, `expectedNetWinnings` in der Währung der
  Startgebühr.
- Später sollen sich Gewinnwahrscheinlichkeiten genauer angeben lassen, pro
  Spiel und pro Preis-Event. Die Domain kann Letzteres bereits
  (`WinProbabilities`), die API bietet es bewusst noch nicht an.
- `winProbability` ist Pflicht und wird validiert (0..1, sonst 400), ein
  fehlender Wechselkurs ergibt 422. Fehler kommen als `ProblemDetail`.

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
- Migrationsplan (alle Schritte erledigt):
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
  7. Startdaten per Liquibase (Altcode ist bereits in Schritt 2 entfallen,
     Preistabellen stehen in Commit `f587b20`), OpenAPI, README für die
     Fachlichkeit (Berechnung der Verteilung, Preis-Events). `ProblemDetail`
     ist seit Schritt 5 vorhanden.
