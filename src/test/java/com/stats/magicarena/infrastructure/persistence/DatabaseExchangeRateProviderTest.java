package com.stats.magicarena.infrastructure.persistence;

import com.stats.magicarena.domain.money.Currency;
import com.stats.magicarena.domain.money.ExchangeRateProvider;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.transaction.annotation.Transactional;

import static org.assertj.core.api.Assertions.assertThat;

@SpringBootTest
@Transactional
class DatabaseExchangeRateProviderTest {

    @Autowired
    private ExchangeRateProvider rates;

    @Autowired
    private JdbcClient jdbc;

    @Test
    void readsRateFromDatabase() {
        jdbc.sql("insert into exchange_rate (from_currency, to_currency, rate) values ('GOLD', 'GEMS', 0.2)").update();

        assertThat(rates.rateFor(Currency.GOLD, Currency.GEMS))
                .hasValueSatisfying(rate -> assertThat(rate).isEqualByComparingTo("0.2"));
    }

    @Test
    void unknownRateIsEmpty() {
        assertThat(rates.rateFor(Currency.GEMS, Currency.GOLD)).isEmpty();
    }
}
