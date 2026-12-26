package com.stats.magicarena.domain.money;

import java.math.BigDecimal;
import java.util.Optional;

@FunctionalInterface
public interface ExchangeRateProvider {

    Optional<BigDecimal> rateFor(Currency from, Currency to);
}
