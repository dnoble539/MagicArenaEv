package com.stats.magicarena.api.event;

import com.stats.magicarena.domain.money.Currency;
import com.stats.magicarena.domain.money.ExchangeRateProvider;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@Transactional
class SeedDataTest {

    @Autowired
    private MockMvc mvc;

    @Autowired
    private JdbcClient jdbc;

    @Autowired
    private ExchangeRateProvider rates;

    private EventApi api;

    @BeforeEach
    void setUp() {
        api = new EventApi(mvc);
    }

    @ParameterizedTest
    @CsvSource(delimiter = '|', textBlock = """
            Premier Draft                      | -426.9
            Pioneer Event                      | -123.03
            Secrets of Strixhaven Arena Direct | 783.44
            Limited Championship Day 2         | 56393.77
            Limited Championship               | 338.36
            """)
    void seededEventsMatchResultsOfFormerHardcodedEvents(String name, double expectedNetWinnings) throws Exception {
        api.calculate(idOfEvent(name), """
                        { "winProbability": 0.57 }
                        """)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.expectedNetWinnings.amount").value(expectedNetWinnings))
                .andExpect(jsonPath("$.expectedNetWinnings.currency").value("GEMS"));
    }

    @Test
    void limitedChampionshipWithFormerDefaultProbabilityForDayTwo() throws Exception {
        long dayTwo = idOfEvent("Limited Championship Day 2");

        api.calculate(idOfEvent("Limited Championship"), """
                        { "winProbability": 0.57, "prizeEventWinProbabilities": { "%d": 0.5 } }
                        """.formatted(dayTwo))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.expectedNetWinnings.amount").value(-1477.14));
    }

    @Test
    void seededExchangeRatesAreAvailable() {
        assertThat(rates.rateFor(Currency.EURO, Currency.GEMS)).hasValueSatisfying(rate -> assertThat(rate).isEqualByComparingTo("194"));
        assertThat(rates.rateFor(Currency.DOLLAR, Currency.EURO)).hasValueSatisfying(rate -> assertThat(rate).isEqualByComparingTo("0.85"));
        assertThat(rates.rateFor(Currency.DOLLAR, Currency.GEMS)).hasValueSatisfying(rate -> assertThat(rate).isEqualByComparingTo("165"));
    }

    private long idOfEvent(String name) {
        return jdbc.sql("select id from magic_event where name = ?").param(name).query(Long.class).single();
    }
}
