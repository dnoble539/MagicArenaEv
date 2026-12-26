package com.stats.magicarena.api.event;

import com.fasterxml.jackson.annotation.JsonSubTypes;
import com.fasterxml.jackson.annotation.JsonTypeInfo;
import com.stats.magicarena.application.event.PrizeCommand;
import com.stats.magicarena.domain.event.CashPrize;
import com.stats.magicarena.domain.event.EventEntryPrize;
import com.stats.magicarena.domain.event.Prize;

@JsonTypeInfo(use = JsonTypeInfo.Id.NAME, property = "type")
@JsonSubTypes({
        @JsonSubTypes.Type(value = CashPrizeDto.class, name = "CASH"),
        @JsonSubTypes.Type(value = EventEntryPrizeDto.class, name = "EVENT_ENTRY")
})
public sealed interface PrizeDto permits CashPrizeDto, EventEntryPrizeDto {

    Integer wins();

    PrizeCommand toCommand();

    static PrizeDto from(int wins, Prize prize) {
        return switch (prize) {
            case CashPrize cash -> CashPrizeDto.from(wins, cash);
            case EventEntryPrize entry -> new EventEntryPrizeDto(wins, entry.eventId().value());
        };
    }
}
