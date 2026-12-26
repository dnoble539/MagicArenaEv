package com.stats.magicarena.api.event;

import com.stats.magicarena.domain.event.EventEvaluation;
import com.stats.magicarena.domain.event.EventId;
import com.stats.magicarena.domain.event.WinProbabilities;

import java.math.BigDecimal;
import java.util.List;

public record CalculationResponse(
        long eventId,
        BigDecimal winProbability,
        List<WinCountProbabilityDto> winCountProbabilities,
        MoneyDto expectedPrizeValue,
        MoneyDto entryFee,
        MoneyDto expectedNetWinnings
) {

    private static final int PROBABILITY_SCALE = 6;

    static CalculationResponse from(EventId eventId, WinProbabilities probabilities, EventEvaluation evaluation) {
        return new CalculationResponse(
                eventId.value(),
                Decimals.normalized(probabilities.defaultProbability().winProb()),
                evaluation.winCountProbabilities().entrySet().stream()
                        .map(entry -> new WinCountProbabilityDto(entry.getKey(), Decimals.rounded(entry.getValue(), PROBABILITY_SCALE)))
                        .toList(),
                MoneyDto.rounded(evaluation.expectedPrizeValue()),
                MoneyDto.from(evaluation.entryFee()),
                MoneyDto.rounded(evaluation.expectedNetWinnings()));
    }
}
