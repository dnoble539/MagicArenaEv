package com.stats.magicarena.domain.event;

import com.stats.magicarena.domain.money.CashAmount;
import com.stats.magicarena.domain.money.Currency;
import com.stats.magicarena.domain.money.ExchangeRateProvider;

import java.util.Objects;
import java.util.Set;

public record CashPrize(CashAmount amount) implements Prize {

    public CashPrize {
        Objects.requireNonNull(amount, "amount");
        if (amount.amount().signum() < 0) {
            throw new InvalidEventException("Prize must not be negative");
        }
    }

    @Override
    public CashAmount valueIn(Currency currency, WinProbabilities probabilities, ExchangeRateProvider rates) {
        return amount.convertTo(currency, rates);
    }

    @Override
    public Set<EventId> prizeEventIds() {
        return Set.of();
    }
}
