package com.stats.magicarena.domain.event;

import java.util.Collection;

public class UnknownPrizeEventException extends IllegalArgumentException {

    public UnknownPrizeEventException(Collection<EventId> ids) {
        super("Event has no prize events with ids " + ids.stream().map(EventId::value).sorted().toList());
    }
}
