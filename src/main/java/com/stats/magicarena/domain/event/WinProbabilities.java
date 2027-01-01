package com.stats.magicarena.domain.event;

import math.Probability;

import java.util.Map;
import java.util.Objects;

public record WinProbabilities(Probability defaultProbability, Map<EventId, Probability> prizeEventProbabilities) {

    public WinProbabilities {
        Objects.requireNonNull(defaultProbability, "defaultProbability");
        prizeEventProbabilities = Map.copyOf(prizeEventProbabilities);
    }

    public static WinProbabilities of(Probability defaultProbability) {
        return new WinProbabilities(defaultProbability, Map.of());
    }

    public Probability forPrizeEvent(EventId eventId) {
        return prizeEventProbabilities.getOrDefault(eventId, defaultProbability);
    }
}
