package com.stats.magicarena.api.event;

import com.stats.magicarena.application.event.EventService;
import com.stats.magicarena.domain.event.EventId;
import com.stats.magicarena.domain.event.StoredEvent;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.servlet.support.ServletUriComponentsBuilder;

import java.net.URI;
import java.util.List;

@RestController
@RequestMapping("/api/events")
class EventController {

    private final EventService events;

    EventController(EventService events) {
        this.events = events;
    }

    @PostMapping
    ResponseEntity<EventResponse> create(@Valid @RequestBody CreateEventRequest request) {
        StoredEvent stored = events.create(request.toCommand());
        URI location = ServletUriComponentsBuilder.fromCurrentRequest()
                .path("/{id}")
                .buildAndExpand(stored.id().value())
                .toUri();
        return ResponseEntity.created(location).body(EventResponse.from(stored));
    }

    @GetMapping
    List<EventResponse> findAll() {
        return events.findAll().stream().map(EventResponse::from).toList();
    }

    @GetMapping("/{id}")
    EventResponse findById(@PathVariable long id) {
        return EventResponse.from(events.findById(new EventId(id)));
    }
}
