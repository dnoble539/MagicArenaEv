package com.stats.magicarena.application.event;

import com.stats.magicarena.domain.money.CashAmount;

import java.util.List;

public record CreateEventCommand(String name, int maxWins, int maxLosses, CashAmount entryFee, List<PrizeCommand> prizes) {
}
