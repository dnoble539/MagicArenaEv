package com.stats.magicarena.api.event;

import com.stats.magicarena.domain.event.EventId;
import com.stats.magicarena.domain.event.WinProbabilities;
import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotNull;
import math.Probability;

import java.math.BigDecimal;
import java.util.Map;
import java.util.stream.Collectors;

public record CalculationRequest(
        @NotNull @DecimalMin("0") @DecimalMax("1") BigDecimal winProbability,
        Map<@NotNull Long, @NotNull @DecimalMin("0") @DecimalMax("1") BigDecimal> prizeEventWinProbabilities
) {

    WinProbabilities toDomain() {
        Map<Long, BigDecimal> perPrizeEvent = prizeEventWinProbabilities == null ? Map.of() : prizeEventWinProbabilities;
        return new WinProbabilities(new Probability(winProbability), perPrizeEvent.entrySet().stream()
                .collect(Collectors.toMap(entry -> new EventId(entry.getKey()), entry -> new Probability(entry.getValue()))));
    }
}
