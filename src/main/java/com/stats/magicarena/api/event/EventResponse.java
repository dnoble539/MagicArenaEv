package com.stats.magicarena.api.event;

import com.stats.magicarena.domain.event.MagicEvent;
import com.stats.magicarena.domain.event.StoredEvent;

import java.util.Comparator;
import java.util.List;

public record EventResponse(long id, String name, int maxWins, int maxLosses, MoneyDto entryFee, List<PrizeDto> prizes) {

    static EventResponse from(StoredEvent stored) {
        MagicEvent event = stored.event();
        List<PrizeDto> prizes = event.prizes().entrySet().stream()
                .flatMap(entry -> entry.getValue().stream().map(prize -> PrizeDto.from(entry.getKey(), prize)))
                .sorted(Comparator.comparing(PrizeDto::wins))
                .toList();
        return new EventResponse(stored.id().value(), event.name(), event.maxWins(), event.maxLosses(),
                MoneyDto.from(event.entryFee()), prizes);
    }
}
