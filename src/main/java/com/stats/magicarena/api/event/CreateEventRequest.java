package com.stats.magicarena.api.event;

import com.stats.magicarena.application.event.CreateEventCommand;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

import java.util.List;

public record CreateEventRequest(
        @NotBlank String name,
        @NotNull Integer maxWins,
        @NotNull Integer maxLosses,
        @NotNull @Valid MoneyDto entryFee,
        @NotNull List<@NotNull @Valid PrizeDto> prizes
) {

    CreateEventCommand toCommand() {
        return new CreateEventCommand(name, maxWins, maxLosses, entryFee.toDomain(),
                prizes.stream().map(PrizeDto::toCommand).toList());
    }
}
