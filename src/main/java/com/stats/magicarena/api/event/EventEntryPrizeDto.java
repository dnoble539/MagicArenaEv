package com.stats.magicarena.api.event;

import com.stats.magicarena.application.event.PrizeCommand;
import com.stats.magicarena.domain.event.EventId;
import jakarta.validation.constraints.NotNull;

public record EventEntryPrizeDto(@NotNull Integer wins, @NotNull Long eventId) implements PrizeDto {

    @Override
    public PrizeCommand toCommand() {
        return new PrizeCommand.EventEntry(wins, new EventId(eventId));
    }
}
