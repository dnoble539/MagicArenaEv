package com.stats.magicarena.infrastructure.persistence;

import com.stats.magicarena.domain.event.CashPrize;
import com.stats.magicarena.domain.event.DuplicateEventNameException;
import com.stats.magicarena.domain.event.EventEntryPrize;
import com.stats.magicarena.domain.event.EventId;
import com.stats.magicarena.domain.event.EventRepository;
import com.stats.magicarena.domain.event.MagicEvent;
import com.stats.magicarena.domain.event.StoredEvent;
import com.stats.magicarena.domain.money.CashAmount;
import com.stats.magicarena.domain.money.Currency;
import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.Map;
import java.util.Set;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

@SpringBootTest
@Transactional
class EventRepositoryAdapterTest {

    @Autowired
    private EventRepository repository;

    @PersistenceContext
    private EntityManager entityManager;

    @Test
    void savedEventCanBeLoadedAgain() {
        MagicEvent premierDraft = new MagicEvent("Test Draft", 7, 3, gems(1500), Map.of(
                0, Set.of(new CashPrize(gems(50))),
                7, Set.of(new CashPrize(gems(2200)), new CashPrize(new CashAmount(new BigDecimal("12.5"), Currency.DOLLAR)))));

        StoredEvent stored = repository.save(premierDraft);
        clearPersistenceContext();

        assertThat(stored.event()).isEqualTo(premierDraft);
        assertThat(repository.findById(stored.id())).contains(stored);
    }

    @Test
    void eventEntryPrizesAreLoadedWithReferencedEvent() {
        StoredEvent day2 = repository.save(day2());
        MagicEvent day1 = day1(day2);

        StoredEvent storedDay1 = repository.save(day1);
        clearPersistenceContext();

        assertThat(repository.findById(storedDay1.id())).contains(new StoredEvent(storedDay1.id(), day1));
    }

    @Test
    void unknownEventIsNotFound() {
        assertThat(repository.findById(new EventId(-1))).isEmpty();
    }

    @Test
    void knowsWhetherNameIsTaken() {
        repository.save(day2());
        clearPersistenceContext();

        assertThat(repository.existsByName("Day 2")).isTrue();
        assertThat(repository.existsByName("Day 3")).isFalse();
    }

    @Test
    void savingDuplicateNameFailsEvenWithoutPriorCheck() {
        repository.save(day2());

        assertThatThrownBy(() -> repository.save(day2()))
                .isInstanceOf(DuplicateEventNameException.class)
                .hasMessageContaining("Day 2");
    }

    @Test
    void otherIntegrityViolationsAreNotReportedAsDuplicateName() {
        MagicEvent referencingUnknownEvent = new MagicEvent("Day 1", 7, 2, gems(5000), Map.of(
                7, Set.of(new EventEntryPrize(new EventId(-1), day2()))));

        assertThatThrownBy(() -> repository.save(referencingUnknownEvent))
                .isInstanceOf(DataIntegrityViolationException.class);
    }

    @Test
    void findAllReturnsStoredEventsOrderedById() {
        StoredEvent day2 = repository.save(day2());
        StoredEvent day1 = repository.save(day1(day2));
        clearPersistenceContext();

        assertThat(repository.findAll()).containsSubsequence(day2, day1);
    }

    private void clearPersistenceContext() {
        entityManager.flush();
        entityManager.clear();
    }

    private static MagicEvent day1(StoredEvent day2) {
        return new MagicEvent("Day 1", 7, 2, gems(5000), Map.of(
                6, Set.of(new CashPrize(gems(5000))),
                7, Set.of(new CashPrize(gems(5500)), new EventEntryPrize(day2.id(), day2.event()))));
    }

    private static MagicEvent day2() {
        return new MagicEvent("Day 2", 6, 2, gems(0), Map.of(
                1, Set.of(new CashPrize(gems(6500))),
                6, Set.of(new CashPrize(new CashAmount(BigDecimal.valueOf(2000), Currency.DOLLAR)))));
    }

    private static CashAmount gems(long amount) {
        return new CashAmount(BigDecimal.valueOf(amount), Currency.GEMS);
    }
}
