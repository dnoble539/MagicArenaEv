package com.stats.magicarena.domain.event;

import java.util.Objects;

public record StoredEvent(EventId id, MagicEvent event) {

    public StoredEvent {
        Objects.requireNonNull(id, "id");
        Objects.requireNonNull(event, "event");
    }
}
