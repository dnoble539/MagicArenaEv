package com.stats.magicarena.infrastructure.persistence;

import com.stats.magicarena.domain.money.Currency;
import com.stats.magicarena.domain.money.ExchangeRateProvider;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.util.Optional;

@Component
class DatabaseExchangeRateProvider implements ExchangeRateProvider {

    private final ExchangeRateJpaRepository rates;

    DatabaseExchangeRateProvider(ExchangeRateJpaRepository rates) {
        this.rates = rates;
    }

    @Override
    public Optional<BigDecimal> rateFor(Currency from, Currency to) {
        return rates.findById(new ExchangeRateId(from, to)).map(ExchangeRateEntity::rate);
    }
}
