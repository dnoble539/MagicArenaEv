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
import static org.assertj.core.api.Assertions.within;

class MagicEventTest {

    private static final ExchangeRateProvider NO_RATES = (from, to) -> Optional.empty();
    private static final Probability HALF = new Probability(new BigDecimal("0.5"));

    @Test
    void winCountProbabilitiesOfPremierDraft() {
        Map<Integer, BigDecimal> distribution = premierDraft().winCountProbabilities(HALF);

        assertThat(distribution).containsOnlyKeys(0, 1, 2, 3, 4, 5, 6, 7);
        Map.of(
                0, "0.125",
                1, "0.1875",
                2, "0.1875",
                3, "0.15625",
                4, "0.1171875",
                5, "0.08203125",
                6, "0.0546875",
                7, "0.08984375"
        ).forEach((wins, expected) -> assertThat(distribution.get(wins)).isEqualByComparingTo(expected));
    }

    @Test
    void evaluatePremierDraft() {
        EventEvaluation evaluation = premierDraft().evaluate(WinProbabilities.of(HALF), NO_RATES);

        assertThat(evaluation.winCountProbabilities()).isEqualTo(premierDraft().winCountProbabilities(HALF));
        assertThat(evaluation.entryFee()).isEqualTo(gems(1500));
        assertThat(evaluation.expectedPrizeValue().currency()).isEqualTo(Currency.GEMS);
        assertThat(evaluation.expectedPrizeValue().amount()).isCloseTo(new BigDecimal("819.53125"), within(new BigDecimal("0.001")));
        assertThat(evaluation.expectedNetWinnings().amount()).isCloseTo(new BigDecimal("-680.46875"), within(new BigDecimal("0.001")));
    }

    @Test
    void missingWinCountMeansNoPrize() {
        MagicEvent event = new MagicEvent("Direct", 1, 1, gems(10), Map.of(1, Set.of(new CashPrize(gems(100)))));

        EventEvaluation evaluation = event.evaluate(WinProbabilities.of(HALF), NO_RATES);

        assertThat(evaluation.expectedPrizeValue().amount()).isEqualByComparingTo("50");
        assertThat(evaluation.expectedNetWinnings().amount()).isEqualByComparingTo("40");
    }

    @Test
    void prizesOfOneWinCountAreAdded() {
        MagicEvent event = new MagicEvent("Direct", 1, 1, gems(0), Map.of(
                1, Set.of(new CashPrize(gems(100)), new CashPrize(gems(20)))));

        assertThat(event.evaluate(WinProbabilities.of(HALF), NO_RATES).expectedPrizeValue().amount()).isEqualByComparingTo("60");
    }

    @Test
    void cashPrizesAreConvertedIntoCurrencyOfEntryFee() {
        ExchangeRateProvider euroToGems = (from, to) ->
                from == Currency.EURO && to == Currency.GEMS ? Optional.of(BigDecimal.valueOf(194)) : Optional.empty();
        MagicEvent event = new MagicEvent("Direct", 1, 1, gems(0), Map.of(
                1, Set.of(new CashPrize(new CashAmount(BigDecimal.TEN, Currency.EURO)))));

        CashAmount expectedPrize = event.evaluate(WinProbabilities.of(HALF), euroToGems).expectedPrizeValue();

        assertThat(expectedPrize.currency()).isEqualTo(Currency.GEMS);
        assertThat(expectedPrize.amount()).isEqualByComparingTo("970");
    }

    @Test
    void winCountsWithoutPrizesAreDropped() {
        MagicEvent withEmptyPrizeSet = new MagicEvent("Direct", 1, 1, gems(10), Map.of(0, Set.of(), 1, Set.of(new CashPrize(gems(100)))));
        MagicEvent withoutEntry = new MagicEvent("Direct", 1, 1, gems(10), Map.of(1, Set.of(new CashPrize(gems(100)))));

        assertThat(withEmptyPrizeSet).isEqualTo(withoutEntry);
        assertThat(withEmptyPrizeSet.prizes()).containsOnlyKeys(1);
    }

    @Test
    void rejectsInvalidEvents() {
        assertThatThrownBy(() -> new MagicEvent(" ", 1, 1, gems(0), Map.of())).isInstanceOf(IllegalArgumentException.class);
        assertThatThrownBy(() -> new MagicEvent("Direct", 0, 1, gems(0), Map.of())).isInstanceOf(IllegalArgumentException.class);
        assertThatThrownBy(() -> new MagicEvent("Direct", 1, 0, gems(0), Map.of())).isInstanceOf(IllegalArgumentException.class);
        assertThatThrownBy(() -> new MagicEvent("Direct", 1, 1, gems(-1), Map.of())).isInstanceOf(IllegalArgumentException.class);
        assertThatThrownBy(() -> new MagicEvent("Direct", 1, 1, gems(0), Map.of(2, Set.of()))).isInstanceOf(IllegalArgumentException.class);
        assertThatThrownBy(() -> new MagicEvent("Direct", 1, 1, gems(0), Map.of(-1, Set.of()))).isInstanceOf(IllegalArgumentException.class);
        assertThatThrownBy(() -> new CashPrize(gems(-1))).isInstanceOf(IllegalArgumentException.class);
    }

    static MagicEvent premierDraft() {
        return new MagicEvent("Premier Draft", 7, 3, gems(1500), Map.of(
                0, Set.of(new CashPrize(gems(50))),
                1, Set.of(new CashPrize(gems(100))),
                2, Set.of(new CashPrize(gems(250))),
                3, Set.of(new CashPrize(gems(1000))),
                4, Set.of(new CashPrize(gems(1400))),
                5, Set.of(new CashPrize(gems(1600))),
                6, Set.of(new CashPrize(gems(1800))),
                7, Set.of(new CashPrize(gems(2200)))
        ));
    }

    private static CashAmount gems(long amount) {
        return new CashAmount(BigDecimal.valueOf(amount), Currency.GEMS);
    }
}
