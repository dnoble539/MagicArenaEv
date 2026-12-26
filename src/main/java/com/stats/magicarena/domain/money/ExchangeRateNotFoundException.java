package com.stats.magicarena.domain.money;

public class ExchangeRateNotFoundException extends RuntimeException {

    public ExchangeRateNotFoundException(Currency from, Currency to) {
        super("No exchange rate from " + from + " to " + to);
    }
}
