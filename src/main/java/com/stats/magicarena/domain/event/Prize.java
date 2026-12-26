package com.stats.magicarena.domain.event;

import com.stats.magicarena.domain.money.CashAmount;
import com.stats.magicarena.domain.money.Currency;
import com.stats.magicarena.domain.money.ExchangeRateProvider;

import java.util.Set;

public sealed interface Prize permits CashPrize, EventEntryPrize {

    CashAmount valueIn(Currency currency, WinProbabilities probabilities, ExchangeRateProvider rates);

    Set<EventId> prizeEventIds();
}
