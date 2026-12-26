# magic-arena-ev

Erwartungswert-Rechner für Magic: The Gathering Arena Events (Drafts / Arena
Directs) als Spring-Boot-REST-Service. Ausgelagert aus `TT-Siegwahrscheinlichkeit`.

Wie Verteilung, Erwartungswert und Preis-Events berechnet werden, steht in
[`domain/event/README.md`](src/main/java/com/stats/magicarena/domain/event/README.md).

## Build & Run

    docker compose up -d
    gradlew.bat build
    gradlew.bat bootRun

`bootRun` braucht die PostgreSQL-Datenbank aus `docker-compose.yml`; die Tests
laufen ohne Docker gegen H2.

Benötigt ein JDK 21 (Gradle-Toolchain).

## API

Interaktive Doku: <http://localhost:8080/swagger-ui.html>, OpenAPI-Dokument
unter `/v3/api-docs`. Fehler kommen als Problem Details
(`application/problem+json`).

| Methode | Pfad                               | Zweck                                       |
|---------|------------------------------------|---------------------------------------------|
| `POST`  | `/api/events`                      | Event mit Preisstruktur anlegen             |
| `GET`   | `/api/events`                      | Alle Events                                 |
| `GET`   | `/api/events/{id}`                 | Ein Event                                   |
| `POST`  | `/api/events/{id}/calculations`    | Verteilung und Erwartungswert berechnen     |

Event anlegen – ein Preis ist entweder ein Geldbetrag (`CASH`) oder die
Teilnahme an einem bereits angelegten Event (`EVENT_ENTRY`):

    curl -X POST localhost:8080/api/events -H "Content-Type: application/json" -d '{
      "name": "Mein Draft", "maxWins": 7, "maxLosses": 3,
      "entryFee": { "amount": 1500, "currency": "GEMS" },
      "prizes": [
        { "type": "CASH", "wins": 7, "amount": 2200, "currency": "GEMS" },
        { "type": "EVENT_ENTRY", "wins": 7, "eventId": 4 }
      ] }'

Berechnen – `prizeEventWinProbabilities` ist optional und überschreibt die
Wahrscheinlichkeit für einzelne Preis-Events (Schlüssel = Event-ID):

    curl -X POST localhost:8080/api/events/5/calculations -H "Content-Type: application/json" \
      -d '{ "winProbability": 0.57, "prizeEventWinProbabilities": { "4": 0.5 } }'

## Startdaten

Liquibase legt die Wechselkurse (EURO→GEMS 194, DOLLAR→EURO 0,85,
DOLLAR→GEMS 165) und diese Events an: Premier Draft, Pioneer Event, Secrets of
Strixhaven Arena Direct, Limited Championship und Limited Championship Day 2
(`src/main/resources/db/changelog/changes/002-seed-data.sql`). Ihre Ergebnisse
entsprechen denen der früher fest kodierten Event-Klassen. Auf einer frischen
Datenbank haben sie die IDs 1 bis 5 in dieser Reihenfolge (Day 2 = 4, Limited
Championship = 5), daher die IDs in den Beispielen oben.

## Abhängigkeit probability-math (MathLib)

Diese App nutzt `com.github.dnoble539:MathLib` über [JitPack](https://jitpack.io)
(siehe `repositories`/`dependencies` in `build.gradle`). Ein Checkout des
`probability-math`-Repos als Nachbarordner ist dafür nicht nötig.

## probability-math-Version anheben

1. Im `probability-math`-Repo die `version` in `build.gradle` erhöhen, committen
   und einen Git-Tag `vMAJOR.MINOR.PATCH` pushen (siehe dortige README).
2. Hier in `build.gradle` die Version im `implementation`-String auf den neuen
   Tag anheben.
