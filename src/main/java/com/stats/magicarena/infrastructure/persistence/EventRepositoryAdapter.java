package com.stats.magicarena.infrastructure.persistence;

import com.stats.magicarena.domain.event.DuplicateEventNameException;
import com.stats.magicarena.domain.event.EventId;
import com.stats.magicarena.domain.event.EventRepository;
import com.stats.magicarena.domain.event.MagicEvent;
import com.stats.magicarena.domain.event.StoredEvent;
import org.hibernate.exception.ConstraintViolationException;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Repository;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Locale;
import java.util.Optional;

@Repository
@Transactional(readOnly = true)
class EventRepositoryAdapter implements EventRepository {

    private static final String UNIQUE_NAME_CONSTRAINT = "uq_magic_event_name";

    private final MagicEventJpaRepository jpaRepository;

    EventRepositoryAdapter(MagicEventJpaRepository jpaRepository) {
        this.jpaRepository = jpaRepository;
    }

    @Override
    @Transactional
    public StoredEvent save(MagicEvent event) {
        try {
            MagicEventEntity saved = jpaRepository.saveAndFlush(MagicEventEntity.from(event));
            return new StoredEvent(new EventId(saved.id()), event);
        } catch (DataIntegrityViolationException exception) {
            if (violates(exception, UNIQUE_NAME_CONSTRAINT)) {
                throw new DuplicateEventNameException(event.name());
            }
            throw exception;
        }
    }

    @Override
    public Optional<StoredEvent> findById(EventId id) {
        return jpaRepository.findById(id.value()).map(this::toStoredEvent);
    }

    @Override
    public List<StoredEvent> findAll() {
        return jpaRepository.findAllByOrderByIdAsc().stream().map(this::toStoredEvent).toList();
    }

    @Override
    public boolean existsByName(String name) {
        return jpaRepository.existsByName(name);
    }

    private StoredEvent toStoredEvent(MagicEventEntity entity) {
        return new StoredEvent(new EventId(entity.id()), entity.toDomain(this::loadPrizeEvent));
    }

    private MagicEvent loadPrizeEvent(long id) {
        return jpaRepository.findById(id)
                .orElseThrow(() -> new IllegalStateException("Referenced prize event " + id + " does not exist"))
                .toDomain(this::loadPrizeEvent);
    }

    private static boolean violates(DataIntegrityViolationException exception, String constraint) {
        return exception.getCause() instanceof ConstraintViolationException violation
                && violation.getConstraintName() != null
                && violation.getConstraintName().toLowerCase(Locale.ROOT).contains(constraint);
    }
}
