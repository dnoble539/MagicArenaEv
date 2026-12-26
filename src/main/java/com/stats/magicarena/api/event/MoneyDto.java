package com.stats.magicarena.api.event;

import com.stats.magicarena.domain.money.CashAmount;
import com.stats.magicarena.domain.money.Currency;
import jakarta.validation.constraints.NotNull;

import java.math.BigDecimal;

public record MoneyDto(@NotNull BigDecimal amount, @NotNull Currency currency) {

    private static final int ROUNDED_SCALE = 2;

    static MoneyDto from(CashAmount cashAmount) {
        return new MoneyDto(Decimals.normalized(cashAmount.amount()), cashAmount.currency());
    }

    static MoneyDto rounded(CashAmount cashAmount) {
        return new MoneyDto(Decimals.rounded(cashAmount.amount(), ROUNDED_SCALE), cashAmount.currency());
    }

    CashAmount toDomain() {
        return new CashAmount(amount, currency);
    }
}
