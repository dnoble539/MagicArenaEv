package com.stats.magicarena.infrastructure.persistence;

import com.stats.magicarena.domain.event.MagicEvent;
import com.stats.magicarena.domain.money.CashAmount;
import com.stats.magicarena.domain.money.Currency;
import jakarta.persistence.CascadeType;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.OneToMany;
import jakarta.persistence.Table;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;
import java.util.function.LongFunction;

import static java.util.stream.Collectors.groupingBy;
import static java.util.stream.Collectors.mapping;
import static java.util.stream.Collectors.toSet;

@Entity
@Table(name = "magic_event")
class MagicEventEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String name;

    private int maxWins;

    private int maxLosses;

    private BigDecimal entryFeeAmount;

    @Enumerated(EnumType.STRING)
    private Currency entryFeeCurrency;

    @OneToMany(mappedBy = "event", cascade = CascadeType.ALL, orphanRemoval = true)
    private List<PrizeEntity> prizes = new ArrayList<>();

    protected MagicEventEntity() {
    }

    static MagicEventEntity from(MagicEvent event) {
        MagicEventEntity entity = new MagicEventEntity();
        entity.name = event.name();
        entity.maxWins = event.maxWins();
        entity.maxLosses = event.maxLosses();
        entity.entryFeeAmount = event.entryFee().amount();
        entity.entryFeeCurrency = event.entryFee().currency();
        event.prizes().forEach((wins, prizes) ->
                prizes.forEach(prize -> entity.prizes.add(PrizeEntity.from(entity, wins, prize))));
        return entity;
    }

    Long id() {
        return id;
    }

    MagicEvent toDomain(LongFunction<MagicEvent> prizeEventLoader) {
        return new MagicEvent(name, maxWins, maxLosses, new CashAmount(entryFeeAmount, entryFeeCurrency),
                prizes.stream().collect(groupingBy(PrizeEntity::wins, mapping(prize -> prize.toDomain(prizeEventLoader), toSet()))));
    }
}
