package com.stats.magicarena.domain.event;

public class DuplicateEventNameException extends RuntimeException {

    public DuplicateEventNameException(String name) {
        super("Event with name '" + name + "' already exists");
    }
}
