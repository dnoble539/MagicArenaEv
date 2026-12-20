package com.stats.magicarena.domain.event;

import java.util.List;
import java.util.Optional;

public interface EventRepository {

    StoredEvent save(MagicEvent event);

    Optional<StoredEvent> findById(EventId id);

    List<StoredEvent> findAll();

    boolean existsByName(String name);
}
