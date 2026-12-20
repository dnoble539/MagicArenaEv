package com.stats.magicarena.domain.event;

import com.stats.magicarena.domain.money.CashAmount;
import com.stats.magicarena.domain.money.ExchangeRateProvider;
import math.Probability;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.SortedMap;
import java.util.TreeMap;
import java.util.stream.Collectors;

import static math.MathFunctions.sum;
import static math.StochasticFunctions.probabilityForMHitsInNTries;

public record MagicEvent(String name, int maxWins, int maxLosses, CashAmount entryFee, Map<Integer, Set<Prize>> prizes) {

    public MagicEvent {
        if (name == null || name.isBlank()) {
            throw new InvalidEventException("Event needs a name");
        }
        if (maxWins < 1 || maxLosses < 1) {
            throw new InvalidEventException("maxWins and maxLosses must be at least 1");
        }
        Objects.requireNonNull(entryFee, "entryFee");
        if (entryFee.amount().signum() < 0) {
            throw new InvalidEventException("Entry fee must not be negative");
        }
        if (prizes.keySet().stream().anyMatch(wins -> wins < 0 || wins > maxWins)) {
            throw new InvalidEventException("Prizes are only possible for 0 to " + maxWins + " wins");
        }
        prizes = prizes.entrySet().stream()
                .filter(entry -> !entry.getValue().isEmpty())
                .collect(Collectors.toUnmodifiableMap(Map.Entry::getKey, entry -> Set.copyOf(entry.getValue())));
    }

    public Set<Prize> prizesFor(int wins) {
        return prizes.getOrDefault(wins, Set.of());
    }

    public EventEvaluation evaluate(WinProbabilities probabilities, ExchangeRateProvider rates) {
        rejectUnknownPrizeEvents(probabilities);
        Probability ownProbability = probabilities.defaultProbability();
        return new EventEvaluation(
                winCountProbabilities(ownProbability),
                expectedPrizeValue(ownProbability, probabilities, rates),
                entryFee);
    }

    public Set<EventId> prizeEventIds() {
        return prizes.values().stream()
                .flatMap(Set::stream)
                .flatMap(prize -> prize.prizeEventIds().stream())
                .collect(Collectors.toUnmodifiableSet());
    }

    private void rejectUnknownPrizeEvents(WinProbabilities probabilities) {
        Set<EventId> known = prizeEventIds();
        List<EventId> unknown = probabilities.prizeEventProbabilities().keySet().stream()
                .filter(id -> !known.contains(id))
                .toList();
        if (!unknown.isEmpty()) {
            throw new UnknownPrizeEventException(unknown);
        }
    }

    CashAmount expectedPrizeValue(Probability ownProbability, WinProbabilities probabilities, ExchangeRateProvider rates) {
        return winCountProbabilities(ownProbability).entrySet().stream()
                .map(entry -> prizeValueFor(entry.getKey(), probabilities, rates).times(entry.getValue()))
                .reduce(CashAmount.zero(entryFee.currency()), CashAmount::plus);
    }

    private CashAmount prizeValueFor(int wins, WinProbabilities probabilities, ExchangeRateProvider rates) {
        return prizesFor(wins).stream()
                .map(prize -> prize.valueIn(entryFee.currency(), probabilities, rates))
                .reduce(CashAmount.zero(entryFee.currency()), CashAmount::plus);
    }

    public SortedMap<Integer, BigDecimal> winCountProbabilities(Probability gameWinProbability) {
        SortedMap<Integer, BigDecimal> distribution = new TreeMap<>();
        for (int wins = 0; wins <= maxWins; wins++) {
            distribution.put(wins, probabilityForExactly(wins, gameWinProbability));
        }
        return distribution;
    }

    private BigDecimal probabilityForExactly(int wins, Probability p) {
        if (wins == 0) {
            return p.looseProb().pow(maxLosses);
        }
        if (wins == maxWins) {
            return sum(0, maxLosses - 1, losses -> probabilityForMHitsInNTries(wins + losses - 1, wins - 1, p))
                    .multiply(p.winProb());
        }
        return probabilityForMHitsInNTries(wins + maxLosses - 1, wins, p).multiply(p.looseProb());
    }
}
