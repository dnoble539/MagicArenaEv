# magic-arena-ev

Erwartungswert-Rechner für Magic: The Gathering Arena Events (Drafts / Arena
Directs). Ausgelagert aus `TT-Siegwahrscheinlichkeit`.

## Build & Run

    docker compose up -d
    gradlew.bat build
    gradlew.bat bootRun

`bootRun` braucht die PostgreSQL-Datenbank aus `docker-compose.yml`; die Tests
laufen ohne Docker gegen H2.

Benötigt ein JDK 21 (Gradle-Toolchain).

## Abhängigkeit probability-math (MathLib)

Diese App nutzt `com.github.dnoble539:MathLib` über [JitPack](https://jitpack.io)
(siehe `repositories`/`dependencies` in `build.gradle`). Ein Checkout des
`probability-math`-Repos als Nachbarordner ist dafür nicht nötig.

## probability-math-Version anheben

1. Im `probability-math`-Repo die `version` in `build.gradle` erhöhen, committen
   und einen Git-Tag `vMAJOR.MINOR.PATCH` pushen (siehe dortige README).
2. Hier in `build.gradle` die Version im `implementation`-String auf den neuen
   Tag anheben.
