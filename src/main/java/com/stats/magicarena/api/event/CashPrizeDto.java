package com.stats.magicarena.api.event;

import com.stats.magicarena.application.event.PrizeCommand;
import com.stats.magicarena.domain.event.CashPrize;
import com.stats.magicarena.domain.money.Currency;
import jakarta.validation.constraints.NotNull;

import java.math.BigDecimal;

public record CashPrizeDto(@NotNull Integer wins, @NotNull BigDecimal amount, @NotNull Currency currency) implements PrizeDto {

    static CashPrizeDto from(int wins, CashPrize prize) {
        MoneyDto money = MoneyDto.from(prize.amount());
        return new CashPrizeDto(wins, money.amount(), money.currency());
    }

    @Override
    public PrizeCommand toCommand() {
        return new PrizeCommand.Cash(wins, new MoneyDto(amount, currency).toDomain());
    }
}
