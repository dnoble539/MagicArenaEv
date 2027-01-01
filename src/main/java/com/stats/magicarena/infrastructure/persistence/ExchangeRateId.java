package com.stats.magicarena.infrastructure.persistence;

import com.stats.magicarena.domain.money.Currency;
import jakarta.persistence.Embeddable;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;

import java.io.Serializable;

@Embeddable
record ExchangeRateId(
        @Enumerated(EnumType.STRING) Currency fromCurrency,
        @Enumerated(EnumType.STRING) Currency toCurrency
) implements Serializable {
}
