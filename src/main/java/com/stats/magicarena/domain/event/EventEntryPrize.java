package com.stats.magicarena.domain.event;

import com.stats.magicarena.domain.money.CashAmount;
import com.stats.magicarena.domain.money.Currency;
import com.stats.magicarena.domain.money.ExchangeRateProvider;

import java.util.Objects;
import java.util.Set;
import java.util.stream.Collectors;
import java.util.stream.Stream;

public record EventEntryPrize(EventId eventId, MagicEvent event) implements Prize {

    public EventEntryPrize {
        Objects.requireNonNull(eventId, "eventId");
        Objects.requireNonNull(event, "event");
    }

    @Override
    public CashAmount valueIn(Currency currency, WinProbabilities probabilities, ExchangeRateProvider rates) {
        return event.expectedPrizeValue(probabilities.forPrizeEvent(eventId), probabilities, rates)
                .convertTo(currency, rates);
    }

    @Override
    public Set<EventId> prizeEventIds() {
        return Stream.concat(Stream.of(eventId), event.prizeEventIds().stream()).collect(Collectors.toUnmodifiableSet());
    }
}
