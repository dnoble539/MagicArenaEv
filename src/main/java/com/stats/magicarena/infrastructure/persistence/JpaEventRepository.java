package com.stats.magicarena.infrastructure.persistence;

import com.stats.magicarena.domain.event.EventId;
import com.stats.magicarena.domain.event.EventRepository;
import com.stats.magicarena.domain.event.MagicEvent;
import com.stats.magicarena.domain.event.StoredEvent;
import org.springframework.stereotype.Repository;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Optional;

@Repository
@Transactional(readOnly = true)
class JpaEventRepository implements EventRepository {

    private final MagicEventJpaRepository events;

    JpaEventRepository(MagicEventJpaRepository events) {
        this.events = events;
    }

    @Override
    @Transactional
    public StoredEvent save(MagicEvent event) {
        MagicEventEntity saved = events.save(MagicEventEntity.from(event));
        return new StoredEvent(new EventId(saved.id()), event);
    }

    @Override
    public Optional<StoredEvent> findById(EventId id) {
        return events.findById(id.value()).map(this::toStoredEvent);
    }

    @Override
    public List<StoredEvent> findAll() {
        return events.findAllByOrderByIdAsc().stream().map(this::toStoredEvent).toList();
    }

    private StoredEvent toStoredEvent(MagicEventEntity entity) {
        return new StoredEvent(new EventId(entity.id()), entity.toDomain(this::loadPrizeEvent));
    }

    private MagicEvent loadPrizeEvent(long id) {
        return events.findById(id)
                .orElseThrow(() -> new IllegalStateException("Referenced prize event " + id + " does not exist"))
                .toDomain(this::loadPrizeEvent);
    }
}
