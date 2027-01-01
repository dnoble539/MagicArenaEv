# magic-arena-ev

Erwartungswert-Rechner für Magic: The Gathering Arena Events (Drafts / Arena
Directs): Spring-Boot-REST-Service mit Vue-Frontend. Ausgelagert aus
`TT-Siegwahrscheinlichkeit`.

Wie Verteilung, Erwartungswert und Preis-Events berechnet werden, steht in
[`domain/event/README.md`](src/main/java/com/stats/magicarena/domain/event/README.md).

## Alles in Containern starten

Braucht Docker und ein JDK 21.

    gradlew.bat bootJar
    docker compose --profile app up -d --build

Die App läuft dann unter <http://magic-arena-ev.localhost>. Chrome, Edge und
Firefox leiten diese Adresse ohne weitere Einrichtung auf den eigenen Rechner.

Für die Adresse **<http://magic-arena-ev.test>** ohne „localhost“ ist einmalig ein
Eintrag in der hosts-Datei nötig. Das erledigt ein Skript. Es braucht
Administratorrechte und fragt danach, Aufruf in einer PowerShell im Projektordner:

    Start-Process powershell -Verb RunAs -ArgumentList "-NoExit -ExecutionPolicy Bypass -File ""$PWD\scripts\setup-hostname.ps1"""

Linux und macOS: `sudo sh scripts/setup-hostname.sh`. Wie man den Eintrag wieder
entfernt, steht jeweils oben im Skript.

Beenden, die Daten bleiben erhalten (mit `-v` würden sie gelöscht):

    docker compose --profile app down

Ist Port 80 belegt, eine Datei `.env` mit der Zeile `FRONTEND_PORT=8088` anlegen.
Der Port gehört dann in die Adresse.

Erreichbar ist die App nur vom eigenen Rechner. Das Frontend reicht `/api` und die
Swagger UI (`/swagger-ui.html`) an das Backend weiter. Eine Anmeldung gibt es noch
nicht, deshalb so nicht ins Netz stellen.

## Backend entwickeln

    docker compose up -d
    gradlew.bat build
    gradlew.bat bootRun

`bootRun` braucht die PostgreSQL-Datenbank aus `docker-compose.yml`; die Tests
laufen ohne Docker gegen H2.

Benötigt ein JDK 21 (Gradle-Toolchain).

## Frontend entwickeln

Vue 3, TypeScript und Nuxt UI, zu finden in `frontend/`. Braucht Node 26 und ein
laufendes Backend (`bootRun`).

    cd frontend
    npm ci
    npm run dev        # http://localhost:5173, leitet /api an localhost:8080 weiter
    npm run check      # Format, Lint, Typen, Tests mit Abdeckung, Build, Browsertests

Die Browsertests laufen in Microsoft Edge. `npm run test:e2e` prüft zusätzlich den
echten Stack; der Aufruf dafür steht in `frontend/playwright.e2e.config.ts`.

Anforderungen, Entscheidungen und Qualitätsregeln: [`docs/frontend/plan.md`](docs/frontend/plan.md),
Gestaltung: [`docs/frontend/design.md`](docs/frontend/design.md).

## API

Interaktive Doku: <http://localhost:8080/swagger-ui.html>, OpenAPI-Dokument
unter `/v3/api-docs`. Fehler kommen als Problem Details
(`application/problem+json`).

| Methode | Pfad                               | Zweck                                       |
|---------|------------------------------------|---------------------------------------------|
| `POST`  | `/api/events`                      | Event mit Preisstruktur anlegen             |
| `GET`   | `/api/events`                      | Alle Events                                 |
| `GET`   | `/api/events/{id}`                 | Ein Event                                   |
| `GET`   | `/api/events/{id}/evaluation`      | Verteilung und Erwartungswert berechnen     |

Event anlegen – ein Preis ist entweder ein Geldbetrag (`CASH`) oder die
Teilnahme an einem bereits angelegten Event (`EVENT_ENTRY`):

    curl -X POST localhost:8080/api/events -H "Content-Type: application/json" -d '{
      "name": "Mein Draft", "maxWins": 7, "maxLosses": 3,
      "entryFee": { "amount": 1500, "currency": "GEMS" },
      "prizes": [
        { "type": "CASH", "wins": 7, "amount": 2200, "currency": "GEMS" },
        { "type": "EVENT_ENTRY", "wins": 7, "eventId": 4 }
      ] }'

Bewerten – `winProbability` (0 bis 1) gilt für jedes Spiel des Events und aller
seiner Preis-Events:

    curl "localhost:8080/api/events/5/evaluation?winProbability=0.57"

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
