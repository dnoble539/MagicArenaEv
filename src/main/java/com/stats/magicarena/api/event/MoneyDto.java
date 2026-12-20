package com.stats.magicarena.api.event;

import com.stats.magicarena.domain.money.CashAmount;
import com.stats.magicarena.domain.money.Currency;
import jakarta.validation.constraints.NotNull;

import java.math.BigDecimal;

public record MoneyDto(@NotNull BigDecimal amount, @NotNull Currency currency) {

    static MoneyDto from(CashAmount cashAmount) {
        BigDecimal stripped = cashAmount.amount().stripTrailingZeros();
        BigDecimal amount = stripped.scale() < 0 ? stripped.setScale(0) : stripped;
        return new MoneyDto(amount, cashAmount.currency());
    }

    CashAmount toDomain() {
        return new CashAmount(amount, currency);
    }
}
