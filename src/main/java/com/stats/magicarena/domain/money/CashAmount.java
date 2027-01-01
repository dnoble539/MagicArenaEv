package com.stats.magicarena.domain.money;

import java.math.BigDecimal;
import java.util.Objects;

public record CashAmount(BigDecimal amount, Currency currency) {

    public CashAmount {
        Objects.requireNonNull(amount, "amount");
        Objects.requireNonNull(currency, "currency");
    }

    public static CashAmount zero(Currency currency) {
        return new CashAmount(BigDecimal.ZERO, currency);
    }

    public CashAmount plus(CashAmount other) {
        requireSameCurrency(other);
        return new CashAmount(amount.add(other.amount), currency);
    }

    public CashAmount minus(CashAmount other) {
        requireSameCurrency(other);
        return new CashAmount(amount.subtract(other.amount), currency);
    }

    public CashAmount times(BigDecimal factor) {
        return new CashAmount(amount.multiply(factor), currency);
    }

    public CashAmount convertTo(Currency target, ExchangeRateProvider rates) {
        if (target == currency) {
            return this;
        }
        BigDecimal rate = rates.rateFor(currency, target)
                .orElseThrow(() -> new ExchangeRateNotFoundException(currency, target));
        return new CashAmount(amount.multiply(rate), target);
    }

    @Override
    public boolean equals(Object other) {
        return other instanceof CashAmount that
                && currency == that.currency
                && amount.compareTo(that.amount) == 0;
    }

    @Override
    public int hashCode() {
        return Objects.hash(amount.stripTrailingZeros(), currency);
    }

    private void requireSameCurrency(CashAmount other) {
        if (other.currency != currency) {
            throw new IllegalArgumentException("Currency mismatch: " + currency + " and " + other.currency);
        }
    }
}
