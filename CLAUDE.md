# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

Windows: use `gradlew.bat`. Bash/git-bash: use `./gradlew`.

- Build: `gradlew.bat build`
- Run all tests: `gradlew.bat test`
- Run a single test method: `gradlew.bat test --tests "magic.MagicEventTest.calculateLikeliHoodPerWinForGivenGameWinPercentage"`
- Run the app: `gradlew.bat run` (the `application` plugin is configured, `mainClass = 'Application'`)

Requires a JDK 21 (Gradle toolchain, auto-detected from `~/.jdks/` etc.).

Test reports land in `build/reports/tests/test/index.html`.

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
