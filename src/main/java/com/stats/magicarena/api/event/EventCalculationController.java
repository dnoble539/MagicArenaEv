package com.stats.magicarena.api.event;

import com.stats.magicarena.application.event.EventService;
import com.stats.magicarena.domain.event.EventId;
import com.stats.magicarena.domain.event.WinProbabilities;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

@RestController
class EventCalculationController {

    private final EventService events;

    EventCalculationController(EventService events) {
        this.events = events;
    }

    @PostMapping("/api/events/{id}/calculations")
    CalculationResponse calculate(@PathVariable long id, @Valid @RequestBody CalculationRequest request) {
        EventId eventId = new EventId(id);
        WinProbabilities probabilities = request.toDomain();
        return CalculationResponse.from(eventId, probabilities, events.evaluate(eventId, probabilities));
    }
}
