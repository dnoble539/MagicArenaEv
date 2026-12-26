package com.stats.magicarena.infrastructure.persistence;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

@SpringBootTest
@Transactional
class SchemaMigrationTest {

    @Autowired
    private JdbcClient jdbc;

    @Test
    void storesEventsWithCashAndEventEntryPrizes() {
        long day2 = insertEvent("Day 2", 0);
        long day1 = insertEvent("Day 1", 5000);

        insertCashPrize(day2, 1, "6500", "GEMS");
        jdbc.sql("insert into prize (event_id, wins, type, prize_event_id) values (?, 7, 'EVENT_ENTRY', ?)")
                .params(day1, day2).update();

        assertThat(jdbc.sql("select count(*) from prize where event_id in (?, ?)").params(day1, day2).query(Long.class).single())
                .isEqualTo(2L);
    }

    @Test
    void storesExchangeRates() {
        jdbc.sql("insert into exchange_rate (from_currency, to_currency, rate) values ('GOLD', 'DOLLAR', 165)").update();

        assertThat(jdbc.sql("select rate from exchange_rate where from_currency = 'GOLD' and to_currency = 'DOLLAR'")
                .query(BigDecimal.class).single()).isEqualByComparingTo("165");
    }

    @Test
    void rejectsInvalidEvents() {
        insertEvent("Test Draft", 1500);

        assertViolation("insert into magic_event (name, max_wins, max_losses, entry_fee_amount, entry_fee_currency) values ('Test Draft', 7, 3, 1500, 'GEMS')");
        assertViolation("insert into magic_event (name, max_wins, max_losses, entry_fee_amount, entry_fee_currency) values ('A', 0, 3, 1500, 'GEMS')");
        assertViolation("insert into magic_event (name, max_wins, max_losses, entry_fee_amount, entry_fee_currency) values ('B', 7, 0, 1500, 'GEMS')");
        assertViolation("insert into magic_event (name, max_wins, max_losses, entry_fee_amount, entry_fee_currency) values ('C', 7, 3, -1, 'GEMS')");
        assertViolation("insert into magic_event (name, max_wins, max_losses, entry_fee_amount, entry_fee_currency) values ('D', 7, 3, 1, null)");
    }

    @Test
    void rejectsInconsistentPrizes() {
        long event = insertEvent("Test Draft", 1500);

        assertViolation("insert into prize (event_id, wins, type) values (" + event + ", 1, 'CASH')");
        assertViolation("insert into prize (event_id, wins, type, amount, currency) values (" + event + ", 1, 'CASH', -1, 'GEMS')");
        assertViolation("insert into prize (event_id, wins, type, amount, currency, prize_event_id) values (" + event + ", 1, 'CASH', 1, 'GEMS', " + event + ")");
        assertViolation("insert into prize (event_id, wins, type) values (" + event + ", 1, 'EVENT_ENTRY')");
        assertViolation("insert into prize (event_id, wins, type, prize_event_id) values (" + event + ", 1, 'EVENT_ENTRY', -42)");
        assertViolation("insert into prize (event_id, wins, type, amount, currency) values (" + event + ", 1, 'OTHER', 1, 'GEMS')");
        assertViolation("insert into prize (event_id, wins, type, amount, currency) values (" + event + ", -1, 'CASH', 1, 'GEMS')");
        assertViolation("insert into prize (event_id, wins, type, amount, currency) values (-42, 1, 'CASH', 1, 'GEMS')");
    }

    @Test
    void rejectsInvalidExchangeRates() {
        jdbc.sql("insert into exchange_rate (from_currency, to_currency, rate) values ('GOLD', 'DOLLAR', 165)").update();

        assertViolation("insert into exchange_rate (from_currency, to_currency, rate) values ('GOLD', 'DOLLAR', 170)");
        assertViolation("insert into exchange_rate (from_currency, to_currency, rate) values ('GOLD', 'EURO', 0)");
    }

    private long insertEvent(String name, long entryFee) {
        jdbc.sql("insert into magic_event (name, max_wins, max_losses, entry_fee_amount, entry_fee_currency) values (?, 7, 3, ?, 'GEMS')")
                .params(name, entryFee).update();
        return jdbc.sql("select id from magic_event where name = ?").param(name).query(Long.class).single();
    }

    private void insertCashPrize(long eventId, int wins, String amount, String currency) {
        jdbc.sql("insert into prize (event_id, wins, type, amount, currency) values (?, ?, 'CASH', ?, ?)")
                .params(eventId, wins, new BigDecimal(amount), currency).update();
    }

    private void assertViolation(String sql) {
        assertThatThrownBy(() -> jdbc.sql(sql).update()).isInstanceOf(DataIntegrityViolationException.class);
    }
}
