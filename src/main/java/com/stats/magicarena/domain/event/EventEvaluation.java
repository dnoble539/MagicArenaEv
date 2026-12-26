package com.stats.magicarena.domain.event;

import com.stats.magicarena.domain.money.CashAmount;

import java.math.BigDecimal;
import java.util.SortedMap;

public record EventEvaluation(
        SortedMap<Integer, BigDecimal> winCountProbabilities,
        CashAmount expectedPrizeValue,
        CashAmount entryFee
) {

    public CashAmount expectedNetWinnings() {
        return expectedPrizeValue.minus(entryFee);
    }
}
