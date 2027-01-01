package com.stats.magicarena.api.event;

import com.stats.magicarena.application.event.EventService;
import com.stats.magicarena.domain.event.EventId;
import com.stats.magicarena.domain.event.StoredEvent;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.tags.Tag;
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

@Tag(name = "Events")
@RestController
@RequestMapping("/api/events")
class EventController {

    private final EventService eventService;

    EventController(EventService eventService) {
        this.eventService = eventService;
    }

    @PostMapping
    @Operation(summary = "Create an event with its prize structure")
    @ApiResponse(responseCode = "201", description = "Event created")
    @ApiResponse(responseCode = "400", description = "Invalid input, duplicate prize or unknown prize event")
    @ApiResponse(responseCode = "409", description = "Event name already exists")
    ResponseEntity<EventResponse> create(@Valid @RequestBody CreateEventRequest request) {
        StoredEvent stored = eventService.create(request.toCommand());
        URI location = ServletUriComponentsBuilder.fromCurrentRequest()
                .path("/{id}")
                .buildAndExpand(stored.id().value())
                .toUri();
        return ResponseEntity.created(location).body(EventResponse.from(stored));
    }

    @GetMapping
    @Operation(summary = "List all events")
    List<EventResponse> findAll() {
        return eventService.findAll().stream().map(EventResponse::from).toList();
    }

    @GetMapping("/{id}")
    @Operation(summary = "Get an event")
    @ApiResponse(responseCode = "200", description = "Event found")
    @ApiResponse(responseCode = "404", description = "Event not found")
    EventResponse findById(@PathVariable long id) {
        return EventResponse.from(eventService.findById(new EventId(id)));
    }
}
