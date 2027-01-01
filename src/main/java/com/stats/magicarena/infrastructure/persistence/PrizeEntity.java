package com.stats.magicarena.infrastructure.persistence;

import com.stats.magicarena.domain.event.CashPrize;
import com.stats.magicarena.domain.event.EventEntryPrize;
import com.stats.magicarena.domain.event.EventId;
import com.stats.magicarena.domain.event.MagicEvent;
import com.stats.magicarena.domain.event.Prize;
import com.stats.magicarena.domain.money.CashAmount;
import com.stats.magicarena.domain.money.Currency;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;

import java.math.BigDecimal;
import java.util.function.LongFunction;

@Entity
@Table(name = "prize")
class PrizeEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "event_id")
    private MagicEventEntity event;

    private int wins;

    @Enumerated(EnumType.STRING)
    private PrizeType type;

    private BigDecimal amount;

    @Enumerated(EnumType.STRING)
    private Currency currency;

    private Long prizeEventId;

    protected PrizeEntity() {
    }

    static PrizeEntity from(MagicEventEntity event, int wins, Prize prize) {
        PrizeEntity entity = new PrizeEntity();
        entity.event = event;
        entity.wins = wins;
        switch (prize) {
            case CashPrize cash -> {
                entity.type = PrizeType.CASH;
                entity.amount = cash.amount().amount();
                entity.currency = cash.amount().currency();
            }
            case EventEntryPrize entry -> {
                entity.type = PrizeType.EVENT_ENTRY;
                entity.prizeEventId = entry.eventId().value();
            }
        }
        return entity;
    }

    int wins() {
        return wins;
    }

    Prize toDomain(LongFunction<MagicEvent> prizeEventLoader) {
        return switch (type) {
            case CASH -> new CashPrize(new CashAmount(amount, currency));
            case EVENT_ENTRY -> new EventEntryPrize(new EventId(prizeEventId), prizeEventLoader.apply(prizeEventId));
        };
    }
}
