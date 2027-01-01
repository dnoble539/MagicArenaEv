package com.stats.magicarena.domain.event;

import com.stats.magicarena.domain.money.CashAmount;
import com.stats.magicarena.domain.money.Currency;
import com.stats.magicarena.domain.money.ExchangeRateProvider;
import math.Probability;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.util.Map;
import java.util.Optional;
import java.util.Set;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class EventEntryPrizeTest {

    private static final ExchangeRateProvider DOLLAR_TO_GEMS = (from, to) ->
            from == Currency.DOLLAR && to == Currency.GEMS ? Optional.of(BigDecimal.valueOf(100)) : Optional.empty();
    private static final EventId DAY_2_ID = new EventId(2L);
    private static final MagicEvent DAY_2 = new MagicEvent("Day 2", 1, 1, gems(0), Map.of(
            1, Set.of(new CashPrize(new CashAmount(BigDecimal.ONE, Currency.DOLLAR)))));
    private static final MagicEvent DAY_1 = new MagicEvent("Day 1", 1, 1, gems(10), Map.of(
            1, Set.of(new EventEntryPrize(DAY_2_ID, DAY_2))));

    @Test
    void entryIsValuedWithDefaultProbabilityAndExpectedPrizeOfReferencedEvent() {
        EventEvaluation evaluation = DAY_1.evaluate(WinProbabilities.of(probability("0.5")), DOLLAR_TO_GEMS);

        assertThat(evaluation.expectedPrizeValue().amount()).isEqualByComparingTo("25");
        assertThat(evaluation.expectedNetWinnings().amount()).isEqualByComparingTo("15");
    }

    @Test
    void entryIsValuedWithProbabilityGivenForReferencedEvent() {
        WinProbabilities probabilities = new WinProbabilities(probability("0.5"), Map.of(DAY_2_ID, probability("0.8")));

        EventEvaluation evaluation = DAY_1.evaluate(probabilities, DOLLAR_TO_GEMS);

        assertThat(evaluation.expectedPrizeValue().amount()).isEqualByComparingTo("40");
    }

    @Test
    void probabilitiesForPrizeEventsFallBackToDefault() {
        WinProbabilities probabilities = new WinProbabilities(probability("0.5"), Map.of(DAY_2_ID, probability("0.8")));

        assertThat(probabilities.forPrizeEvent(DAY_2_ID)).isEqualTo(probability("0.8"));
        assertThat(probabilities.forPrizeEvent(new EventId(99L))).isEqualTo(probability("0.5"));
    }

    @Test
    void prizeEventIdsContainNestedPrizeEvents() {
        EventId day3Id = new EventId(3L);
        MagicEvent day3 = new MagicEvent("Day 3", 1, 1, gems(0), Map.of(1, Set.of(new CashPrize(gems(1)))));
        MagicEvent day2 = new MagicEvent("Day 2", 1, 1, gems(0), Map.of(1, Set.of(new EventEntryPrize(day3Id, day3))));
        MagicEvent day1 = new MagicEvent("Day 1", 1, 1, gems(0), Map.of(1, Set.of(new EventEntryPrize(DAY_2_ID, day2))));

        assertThat(day1.prizeEventIds()).containsExactlyInAnyOrder(DAY_2_ID, day3Id);
        assertThat(day3.prizeEventIds()).isEmpty();
    }

    @Test
    void probabilitiesForUnknownPrizeEventsAreRejected() {
        WinProbabilities probabilities = new WinProbabilities(probability("0.5"), Map.of(new EventId(99L), probability("0.8")));

        assertThatThrownBy(() -> DAY_1.evaluate(probabilities, DOLLAR_TO_GEMS))
                .isInstanceOf(UnknownPrizeEventException.class)
                .hasMessageContaining("99");
    }

    @Test
    void requiresReferencedEvent() {
        assertThatThrownBy(() -> new EventEntryPrize(null, DAY_2)).isInstanceOf(NullPointerException.class);
        assertThatThrownBy(() -> new EventEntryPrize(DAY_2_ID, null)).isInstanceOf(NullPointerException.class);
    }

    private static Probability probability(String value) {
        return new Probability(new BigDecimal(value));
    }

    private static CashAmount gems(long amount) {
        return new CashAmount(BigDecimal.valueOf(amount), Currency.GEMS);
    }
}
