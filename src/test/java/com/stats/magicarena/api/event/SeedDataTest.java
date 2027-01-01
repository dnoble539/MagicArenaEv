package com.stats.magicarena.api.event;

import com.stats.magicarena.application.event.EventService;
import com.stats.magicarena.domain.event.EventEvaluation;
import com.stats.magicarena.domain.event.EventId;
import com.stats.magicarena.domain.event.WinProbabilities;
import com.stats.magicarena.domain.money.Currency;
import com.stats.magicarena.domain.money.ExchangeRateProvider;
import math.Probability;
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

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.Map;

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

    @Autowired
    private EventService eventService;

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
        api.evaluate(idOfEvent(name), "0.57")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.expectedNetWinnings.amount").value(expectedNetWinnings))
                .andExpect(jsonPath("$.expectedNetWinnings.currency").value("GEMS"));
    }

    @Test
    void limitedChampionshipWithFormerDefaultProbabilityForDayTwo() {
        EventId dayTwo = new EventId(idOfEvent("Limited Championship Day 2"));
        WinProbabilities probabilities = new WinProbabilities(
                new Probability(new BigDecimal("0.57")), Map.of(dayTwo, new Probability(new BigDecimal("0.5"))));

        EventEvaluation evaluation = eventService.evaluate(new EventId(idOfEvent("Limited Championship")), probabilities);

        assertThat(evaluation.expectedNetWinnings().amount().setScale(2, RoundingMode.HALF_UP)).isEqualByComparingTo("-1477.14");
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
