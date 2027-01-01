package com.stats.magicarena.infrastructure.persistence;

import com.stats.magicarena.domain.money.Currency;
import com.stats.magicarena.domain.money.ExchangeRateProvider;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.util.Optional;

@Component
class DatabaseExchangeRateProvider implements ExchangeRateProvider {

    private final ExchangeRateJpaRepository jpaRepository;

    DatabaseExchangeRateProvider(ExchangeRateJpaRepository jpaRepository) {
        this.jpaRepository = jpaRepository;
    }

    @Override
    public Optional<BigDecimal> rateFor(Currency from, Currency to) {
        return jpaRepository.findById(new ExchangeRateId(from, to)).map(ExchangeRateEntity::rate);
    }
}
