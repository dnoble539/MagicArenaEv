package com.stats.magicarena.application.event;

import com.stats.magicarena.domain.event.EventId;
import com.stats.magicarena.domain.money.CashAmount;

public sealed interface PrizeCommand {

    int wins();

    record Cash(int wins, CashAmount amount) implements PrizeCommand {
    }

    record EventEntry(int wins, EventId eventId) implements PrizeCommand {
    }
}
