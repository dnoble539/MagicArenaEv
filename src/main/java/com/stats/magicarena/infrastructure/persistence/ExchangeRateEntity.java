package com.stats.magicarena.infrastructure.persistence;

import jakarta.persistence.EmbeddedId;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;

import java.math.BigDecimal;

@Entity
@Table(name = "exchange_rate")
class ExchangeRateEntity {

    @EmbeddedId
    private ExchangeRateId id;

    private BigDecimal rate;

    protected ExchangeRateEntity() {
    }

    BigDecimal rate() {
        return rate;
    }
}
