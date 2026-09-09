# magic-arena-ev

Erwartungswert-Rechner für Magic: The Gathering Arena Events (Drafts / Arena
Directs). Ausgelagert aus `TT-Siegwahrscheinlichkeit`.

## Build & Run

    gradlew.bat test
    gradlew.bat run

Benötigt ein JDK 19 (Gradle-Toolchain).

## Abhängigkeit probability-math

Diese App nutzt `com.stats:probability-math` per Gradle Composite Build. Dafür
muss das Repo `probability-math` als **Nachbarordner** ausgecheckt sein
(`../probability-math`, siehe `settings.gradle`).

Alternativ ohne Nachbarordner: im Library-Repo einmal

    gradlew.bat publishToMavenLocal

ausführen und die `includeBuild`-Zeile in `settings.gradle` auskommentieren —
dann zieht Gradle die Library aus `~/.m2`.

## probability-math-Version anheben

1. In `probability-math/build.gradle` die `version` erhöhen (nur nötig, wenn ein
   alter Stand erhalten bleiben soll — beim Composite Build sonst irrelevant).
2. Hier in `build.gradle` die Version im `implementation`-String nachziehen.
