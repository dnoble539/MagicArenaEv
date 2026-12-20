package com.stats.magicarena.application.event;

import com.stats.magicarena.domain.event.EventId;

public class EventNotFoundException extends RuntimeException {

    public EventNotFoundException(EventId id) {
        super("Event " + id.value() + " not found");
    }
}
