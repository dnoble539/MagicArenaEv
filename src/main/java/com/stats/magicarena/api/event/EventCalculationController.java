package com.stats.magicarena.api.event;

import com.stats.magicarena.application.event.EventService;
import com.stats.magicarena.domain.event.EventId;
import com.stats.magicarena.domain.event.WinProbabilities;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

@Tag(name = "Calculations")
@RestController
class EventCalculationController {

    private final EventService eventService;

    EventCalculationController(EventService eventService) {
        this.eventService = eventService;
    }

    @PostMapping("/api/events/{id}/calculations")
    @Operation(
            summary = "Calculate win distribution and expected winnings of an event",
            description = "Prize events are valued with winProbability unless prizeEventWinProbabilities "
                    + "contains a probability for their event id. Amounts are rounded to 2, probabilities to 6 decimals.")
    @ApiResponse(responseCode = "200", description = "Calculation result")
    @ApiResponse(responseCode = "400", description = "Invalid probability or probability for an event that is no prize event")
    @ApiResponse(responseCode = "404", description = "Event not found")
    @ApiResponse(responseCode = "422", description = "Missing exchange rate for a prize currency")
    CalculationResponse calculate(@PathVariable long id, @Valid @RequestBody CalculationRequest request) {
        EventId eventId = new EventId(id);
        WinProbabilities probabilities = request.toDomain();
        return CalculationResponse.from(eventId, probabilities, eventService.evaluate(eventId, probabilities));
    }
}
