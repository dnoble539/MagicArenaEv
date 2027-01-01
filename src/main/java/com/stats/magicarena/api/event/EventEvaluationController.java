package com.stats.magicarena.api.event;

import com.stats.magicarena.application.event.EventService;
import com.stats.magicarena.domain.event.EventId;
import com.stats.magicarena.domain.event.WinProbabilities;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import math.Probability;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.math.BigDecimal;

@Tag(name = "Evaluation")
@RestController
class EventEvaluationController {

    private final EventService eventService;

    EventEvaluationController(EventService eventService) {
        this.eventService = eventService;
    }

    @GetMapping("/api/events/{id}/evaluation")
    @Operation(
            summary = "Evaluate win distribution and expected winnings of an event",
            description = "winProbability applies to every game of the event and of all its prize events. "
                    + "Amounts are rounded to 2, probabilities to 6 decimals.")
    @ApiResponse(responseCode = "200", description = "Evaluation result")
    @ApiResponse(responseCode = "400", description = "Missing or invalid probability")
    @ApiResponse(responseCode = "404", description = "Event not found")
    @ApiResponse(responseCode = "422", description = "Missing exchange rate for a prize currency")
    EvaluationResponse evaluate(
            @PathVariable long id,
            @RequestParam @DecimalMin("0") @DecimalMax("1") BigDecimal winProbability) {
        EventId eventId = new EventId(id);
        WinProbabilities probabilities = WinProbabilities.of(new Probability(winProbability));
        return EvaluationResponse.from(eventId, probabilities, eventService.evaluate(eventId, probabilities));
    }
}
