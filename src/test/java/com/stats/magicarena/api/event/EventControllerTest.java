package com.stats.magicarena.api.event;

import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;

import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.hasItem;
import static org.hamcrest.Matchers.hasItems;
import static org.hamcrest.Matchers.matchesPattern;
import static org.hamcrest.Matchers.startsWith;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@Transactional
class EventControllerTest {

    private static final String PREMIER_DRAFT = """
            {
              "name": "Premier Draft",
              "maxWins": 7,
              "maxLosses": 3,
              "entryFee": { "amount": 1500, "currency": "GEMS" },
              "prizes": [
                { "type": "CASH", "wins": 7, "amount": 2200, "currency": "GEMS" },
                { "type": "CASH", "wins": 0, "amount": 50, "currency": "GEMS" },
                { "type": "CASH", "wins": 3, "amount": 1000, "currency": "GEMS" }
              ]
            }
            """;

    private static final String DAY_2 = """
            {
              "name": "Day 2",
              "maxWins": 6,
              "maxLosses": 2,
              "entryFee": { "amount": 0, "currency": "GEMS" },
              "prizes": [ { "type": "CASH", "wins": 6, "amount": 2000, "currency": "DOLLAR" } ]
            }
            """;

    @Autowired
    private MockMvc mvc;

    private EventApi api;

    @PersistenceContext
    private EntityManager entityManager;

    @BeforeEach
    void setUp() {
        api = new EventApi(mvc);
    }

    @Test
    void createsEvent() throws Exception {
        api.postEvent(PREMIER_DRAFT)
                .andExpect(status().isCreated())
                .andExpect(header().string(HttpHeaders.LOCATION, matchesPattern(".*/api/events/\\d+")))
                .andExpect(jsonPath("$.id").isNumber())
                .andExpect(jsonPath("$.name").value("Premier Draft"))
                .andExpect(jsonPath("$.maxWins").value(7))
                .andExpect(jsonPath("$.maxLosses").value(3))
                .andExpect(jsonPath("$.entryFee.amount").value(1500))
                .andExpect(jsonPath("$.entryFee.currency").value("GEMS"))
                .andExpect(jsonPath("$.prizes.length()").value(3))
                .andExpect(jsonPath("$.prizes[0].type").value("CASH"))
                .andExpect(jsonPath("$.prizes[0].wins").value(0))
                .andExpect(jsonPath("$.prizes[0].amount").value(50))
                .andExpect(jsonPath("$.prizes[0].currency").value("GEMS"))
                .andExpect(jsonPath("$.prizes[1].wins").value(3))
                .andExpect(jsonPath("$.prizes[2].wins").value(7));
    }

    @Test
    void createdEventCanBeReadAgain() throws Exception {
        String location = api.create(PREMIER_DRAFT);
        entityManager.flush();
        entityManager.clear();

        mvc.perform(get(location))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(EventApi.idOf(location)))
                .andExpect(jsonPath("$.name").value("Premier Draft"))
                .andExpect(jsonPath("$.prizes.length()").value(3))
                .andExpect(content().string(containsString("\"entryFee\":{\"amount\":1500,\"currency\":\"GEMS\"}")));
    }

    @Test
    void createsEventWithPrizeEvent() throws Exception {
        long day2 = EventApi.idOf(api.create(DAY_2));

        api.postEvent("""
                {
                  "name": "Day 1",
                  "maxWins": 7,
                  "maxLosses": 2,
                  "entryFee": { "amount": 5000, "currency": "GEMS" },
                  "prizes": [
                    { "type": "CASH", "wins": 7, "amount": 5500, "currency": "GEMS" },
                    { "type": "EVENT_ENTRY", "wins": 7, "eventId": %d }
                  ]
                }
                """.formatted(day2))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.prizes[?(@.type == 'EVENT_ENTRY')].eventId").value(hasItem((int) day2)))
                .andExpect(jsonPath("$.prizes[?(@.type == 'EVENT_ENTRY')].wins").value(hasItem(7)));
    }

    @Test
    void listsAllEvents() throws Exception {
        api.create(PREMIER_DRAFT);
        api.create(DAY_2);

        mvc.perform(get("/api/events"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[*].name").value(hasItems("Premier Draft", "Day 2")));
    }

    @Test
    void unknownEventIsNotFound() throws Exception {
        mvc.perform(get("/api/events/999999"))
                .andExpect(status().isNotFound())
                .andExpect(content().contentType(MediaType.APPLICATION_PROBLEM_JSON))
                .andExpect(jsonPath("$.status").value(404))
                .andExpect(jsonPath("$.detail").value(containsString("999999")));
    }

    @Test
    void duplicateNameIsConflict() throws Exception {
        api.create(PREMIER_DRAFT);

        api.postEvent(PREMIER_DRAFT)
                .andExpect(status().isConflict())
                .andExpect(content().contentType(MediaType.APPLICATION_PROBLEM_JSON))
                .andExpect(jsonPath("$.detail").value(containsString("Premier Draft")));
    }

    @Test
    void unknownPrizeEventIsRejected() throws Exception {
        api.postEvent("""
                {
                  "name": "Day 1", "maxWins": 7, "maxLosses": 2,
                  "entryFee": { "amount": 5000, "currency": "GEMS" },
                  "prizes": [ { "type": "EVENT_ENTRY", "wins": 7, "eventId": 999999 } ]
                }
                """)
                .andExpect(status().isBadRequest())
                .andExpect(content().contentType(MediaType.APPLICATION_PROBLEM_JSON))
                .andExpect(jsonPath("$.detail").value(containsString("999999")));
    }

    @Test
    void duplicatePrizesAreRejected() throws Exception {
        api.postEvent("""
                {
                  "name": "Direct", "maxWins": 7, "maxLosses": 2,
                  "entryFee": { "amount": 6000, "currency": "GEMS" },
                  "prizes": [
                    { "type": "CASH", "wins": 7, "amount": 100, "currency": "GEMS" },
                    { "type": "CASH", "wins": 7, "amount": 100.00, "currency": "GEMS" }
                  ]
                }
                """)
                .andExpect(status().isBadRequest())
                .andExpect(content().contentType(MediaType.APPLICATION_PROBLEM_JSON))
                .andExpect(jsonPath("$.detail").value(containsString("Duplicate prize")));
    }

    @Test
    void domainRulesAreEnforced() throws Exception {
        api.postEvent("""
                {
                  "name": "Direct", "maxWins": 7, "maxLosses": 2,
                  "entryFee": { "amount": 6000, "currency": "GEMS" },
                  "prizes": [ { "type": "CASH", "wins": 8, "amount": 100, "currency": "GEMS" } ]
                }
                """)
                .andExpect(status().isBadRequest())
                .andExpect(content().contentType(MediaType.APPLICATION_PROBLEM_JSON))
                .andExpect(jsonPath("$.detail").value("Prizes are only possible for 0 to 7 wins"));
    }

    @Test
    void missingFieldsAreRejected() throws Exception {
        api.postEvent("""
                { "maxWins": 7, "prizes": [ { "type": "CASH", "wins": 7, "currency": "GEMS" } ] }
                """)
                .andExpect(status().isBadRequest())
                .andExpect(content().contentType(MediaType.APPLICATION_PROBLEM_JSON))
                .andExpect(jsonPath("$.errors").value(hasItems(
                        startsWith("name:"), startsWith("maxLosses:"), startsWith("entryFee:"), startsWith("prizes[0].amount:"))));
    }

    @Test
    void malformedRequestsAreRejected() throws Exception {
        api.postEvent("""
                { "name": "Direct", "maxWins": 7, "maxLosses": 2,
                  "entryFee": { "amount": 1, "currency": "GEMS" },
                  "prizes": [ { "type": "BOOSTER", "wins": 7 } ] }
                """)
                .andExpect(status().isBadRequest())
                .andExpect(content().contentType(MediaType.APPLICATION_PROBLEM_JSON));

        api.postEvent("""
                { "name": "Direct", "maxWins": 7, "maxLosses": 2,
                  "entryFee": { "amount": 1, "currency": "YEN" }, "prizes": [] }
                """)
                .andExpect(status().isBadRequest())
                .andExpect(content().contentType(MediaType.APPLICATION_PROBLEM_JSON));
    }
}
