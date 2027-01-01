package com.stats.magicarena.api.event;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;

import static com.stats.magicarena.api.event.EventApi.idOf;
import static org.hamcrest.Matchers.allOf;
import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.startsWith;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@Transactional
class EventEvaluationControllerTest {

    private static final String PREMIER_DRAFT = """
            {
              "name": "Test Draft", "maxWins": 7, "maxLosses": 3,
              "entryFee": { "amount": 1500, "currency": "GEMS" },
              "prizes": [
                { "type": "CASH", "wins": 0, "amount": 50, "currency": "GEMS" },
                { "type": "CASH", "wins": 1, "amount": 100, "currency": "GEMS" },
                { "type": "CASH", "wins": 2, "amount": 250, "currency": "GEMS" },
                { "type": "CASH", "wins": 3, "amount": 1000, "currency": "GEMS" },
                { "type": "CASH", "wins": 4, "amount": 1400, "currency": "GEMS" },
                { "type": "CASH", "wins": 5, "amount": 1600, "currency": "GEMS" },
                { "type": "CASH", "wins": 6, "amount": 1800, "currency": "GEMS" },
                { "type": "CASH", "wins": 7, "amount": 2200, "currency": "GEMS" }
              ]
            }
            """;

    @Autowired
    private MockMvc mvc;

    @Autowired
    private JdbcClient jdbc;

    private EventApi api;

    @BeforeEach
    void setUp() {
        api = new EventApi(mvc);
    }

    @Test
    void returnsDistributionAndExpectedWinnings() throws Exception {
        long premierDraft = idOf(api.create(PREMIER_DRAFT));

        api.evaluate(premierDraft, "0.5")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.eventId").value(premierDraft))
                .andExpect(jsonPath("$.winProbability").value(0.5))
                .andExpect(jsonPath("$.winCountProbabilities.length()").value(8))
                .andExpect(jsonPath("$.winCountProbabilities[0].wins").value(0))
                .andExpect(jsonPath("$.winCountProbabilities[0].probability").value(0.125))
                .andExpect(jsonPath("$.winCountProbabilities[7].wins").value(7))
                .andExpect(jsonPath("$.winCountProbabilities[7].probability").value(0.089844))
                .andExpect(jsonPath("$.expectedPrizeValue.amount").value(819.53))
                .andExpect(jsonPath("$.expectedPrizeValue.currency").value("GEMS"))
                .andExpect(jsonPath("$.entryFee.amount").value(1500))
                .andExpect(jsonPath("$.entryFee.currency").value("GEMS"))
                .andExpect(jsonPath("$.expectedNetWinnings.amount").value(-680.47))
                .andExpect(jsonPath("$.expectedNetWinnings.currency").value("GEMS"));
    }

    @Test
    void prizeEventsUseTheSameProbability() throws Exception {
        long day2 = idOf(api.create(oneGameEvent("Day 2", 0, """
                { "type": "CASH", "wins": 1, "amount": 100, "currency": "GEMS" }""")));
        long day1 = idOf(api.create(oneGameEvent("Day 1", 10, """
                { "type": "EVENT_ENTRY", "wins": 1, "eventId": %d }""".formatted(day2))));

        api.evaluate(day1, "0.5")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.expectedPrizeValue.amount").value(25))
                .andExpect(jsonPath("$.expectedNetWinnings.amount").value(15));
    }

    @Test
    void convertsCurrenciesWithStoredExchangeRates() throws Exception {
        jdbc.sql("insert into exchange_rate (from_currency, to_currency, rate) values ('GOLD', 'GEMS', 0.2)").update();
        long event = idOf(api.create(oneGameEvent("Gold Event", 0, """
                { "type": "CASH", "wins": 1, "amount": 10, "currency": "GOLD" }""")));

        api.evaluate(event, "0.5")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.expectedPrizeValue.amount").value(1))
                .andExpect(jsonPath("$.expectedPrizeValue.currency").value("GEMS"));
    }

    @Test
    void missingExchangeRateIsUnprocessable() throws Exception {
        long event = idOf(api.create("""
                {
                  "name": "Euro Event", "maxWins": 1, "maxLosses": 1,
                  "entryFee": { "amount": 1, "currency": "EURO" },
                  "prizes": [ { "type": "CASH", "wins": 1, "amount": 10, "currency": "GOLD" } ]
                }
                """));

        api.evaluate(event, "0.5")
                .andExpect(status().isUnprocessableContent())
                .andExpect(content().contentType(MediaType.APPLICATION_PROBLEM_JSON))
                .andExpect(jsonPath("$.detail").value(allOf(containsString("GOLD"), containsString("EURO"))));
    }

    @Test
    void unknownEventIsNotFound() throws Exception {
        api.evaluate(999999, "0.5")
                .andExpect(status().isNotFound())
                .andExpect(content().contentType(MediaType.APPLICATION_PROBLEM_JSON))
                .andExpect(jsonPath("$.detail").value("Event 999999 not found"));
    }

    @ParameterizedTest
    @ValueSource(strings = {"-0.1", "1.5"})
    void probabilityMustBeBetweenZeroAndOne(String winProbability) throws Exception {
        long premierDraft = idOf(api.create(PREMIER_DRAFT));

        api.evaluate(premierDraft, winProbability)
                .andExpect(status().isBadRequest())
                .andExpect(content().contentType(MediaType.APPLICATION_PROBLEM_JSON))
                .andExpect(jsonPath("$.errors.length()").value(1))
                .andExpect(jsonPath("$.errors[0]").value(startsWith("winProbability: ")));
    }

    @ParameterizedTest
    @ValueSource(strings = {"0", "1"})
    void boundaryProbabilitiesAreAllowed(String winProbability) throws Exception {
        api.evaluate(idOf(api.create(PREMIER_DRAFT)), winProbability).andExpect(status().isOk());
    }

    @ParameterizedTest
    @ValueSource(strings = {"", "abc"})
    void missingOrUnreadableProbabilityIsRejected(String winProbability) throws Exception {
        api.evaluate(idOf(api.create(PREMIER_DRAFT)), winProbability)
                .andExpect(status().isBadRequest())
                .andExpect(content().contentType(MediaType.APPLICATION_PROBLEM_JSON))
                .andExpect(jsonPath("$.detail").value(containsString("winProbability")));
    }

    private static String oneGameEvent(String name, long entryFeeGems, String prize) {
        return """
                {
                  "name": "%s", "maxWins": 1, "maxLosses": 1,
                  "entryFee": { "amount": %d, "currency": "GEMS" },
                  "prizes": [ %s ]
                }
                """.formatted(name, entryFeeGems, prize);
    }
}
