package com.stats.magicarena.domain.money;

import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class CashAmountTest {

    private static final ExchangeRateProvider DOLLAR_TO_GEMS = (from, to) ->
            from == Currency.DOLLAR && to == Currency.GEMS ? Optional.of(BigDecimal.valueOf(165)) : Optional.empty();

    @Test
    void convertsWithRateFromProvider() {
        assertThat(dollar("2").convertTo(Currency.GEMS, DOLLAR_TO_GEMS).amount()).isEqualByComparingTo("330");
    }

    @Test
    void conversionIntoSameCurrencyNeedsNoRate() {
        assertThat(dollar("2").convertTo(Currency.DOLLAR, (from, to) -> Optional.empty())).isEqualTo(dollar("2"));
    }

    @Test
    void conversionWithoutKnownRateFails() {
        assertThatThrownBy(() -> gems("1").convertTo(Currency.DOLLAR, DOLLAR_TO_GEMS))
                .isInstanceOf(ExchangeRateNotFoundException.class)
                .hasMessageContaining("GEMS")
                .hasMessageContaining("DOLLAR");
    }

    @Test
    void arithmeticInSameCurrency() {
        assertThat(gems("5").plus(gems("3")).amount()).isEqualByComparingTo("8");
        assertThat(gems("5").minus(gems("3")).amount()).isEqualByComparingTo("2");
        assertThat(gems("5").times(new BigDecimal("0.5")).amount()).isEqualByComparingTo("2.5");
        assertThat(CashAmount.zero(Currency.EURO)).isEqualTo(new CashAmount(BigDecimal.ZERO, Currency.EURO));
    }

    @Test
    void arithmeticWithDifferentCurrenciesFails() {
        assertThatThrownBy(() -> gems("5").plus(dollar("1"))).isInstanceOf(IllegalArgumentException.class);
        assertThatThrownBy(() -> gems("5").minus(dollar("1"))).isInstanceOf(IllegalArgumentException.class);
    }

    @Test
    void equalityIgnoresScale() {
        assertThat(gems("1500.0000")).isEqualTo(gems("1500")).hasSameHashCodeAs(gems("1500"));
        assertThat(gems("1500")).isNotEqualTo(gems("1501")).isNotEqualTo(dollar("1500"));
    }

    @Test
    void requiresAmountAndCurrency() {
        assertThatThrownBy(() -> new CashAmount(null, Currency.GEMS)).isInstanceOf(NullPointerException.class);
        assertThatThrownBy(() -> new CashAmount(BigDecimal.ONE, null)).isInstanceOf(NullPointerException.class);
    }

    private static CashAmount gems(String amount) {
        return new CashAmount(new BigDecimal(amount), Currency.GEMS);
    }

    private static CashAmount dollar(String amount) {
        return new CashAmount(new BigDecimal(amount), Currency.DOLLAR);
    }
}
