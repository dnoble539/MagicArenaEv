package com.stats.magicarena.application.event;

import com.stats.magicarena.domain.event.CashPrize;
import com.stats.magicarena.domain.event.DuplicateEventNameException;
import com.stats.magicarena.domain.event.EventEntryPrize;
import com.stats.magicarena.domain.event.EventEvaluation;
import com.stats.magicarena.domain.event.EventId;
import com.stats.magicarena.domain.event.EventRepository;
import com.stats.magicarena.domain.event.InvalidEventException;
import com.stats.magicarena.domain.event.MagicEvent;
import com.stats.magicarena.domain.event.Prize;
import com.stats.magicarena.domain.event.StoredEvent;
import com.stats.magicarena.domain.event.WinProbabilities;
import com.stats.magicarena.domain.money.ExchangeRateProvider;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

@Service
@Transactional
public class EventService {

    private final EventRepository eventRepository;
    private final ExchangeRateProvider exchangeRateProvider;

    public EventService(EventRepository eventRepository, ExchangeRateProvider exchangeRateProvider) {
        this.eventRepository = eventRepository;
        this.exchangeRateProvider = exchangeRateProvider;
    }

    public StoredEvent create(CreateEventCommand command) {
        if (eventRepository.existsByName(command.name())) {
            throw new DuplicateEventNameException(command.name());
        }
        return eventRepository.save(new MagicEvent(command.name(), command.maxWins(), command.maxLosses(), command.entryFee(),
                prizesByWins(command.prizes())));
    }

    @Transactional(readOnly = true)
    public StoredEvent findById(EventId id) {
        return eventRepository.findById(id).orElseThrow(() -> new EventNotFoundException(id));
    }

    @Transactional(readOnly = true)
    public List<StoredEvent> findAll() {
        return eventRepository.findAll();
    }

    @Transactional(readOnly = true)
    public EventEvaluation evaluate(EventId id, WinProbabilities probabilities) {
        return findById(id).event().evaluate(probabilities, exchangeRateProvider);
    }

    private Map<Integer, Set<Prize>> prizesByWins(List<PrizeCommand> prizes) {
        Map<Integer, Set<Prize>> prizesByWins = new HashMap<>();
        for (PrizeCommand prize : prizes) {
            if (!prizesByWins.computeIfAbsent(prize.wins(), wins -> new HashSet<>()).add(toPrize(prize))) {
                throw new InvalidEventException("Duplicate prize for " + prize.wins() + " wins");
            }
        }
        return prizesByWins;
    }

    private Prize toPrize(PrizeCommand prize) {
        return switch (prize) {
            case PrizeCommand.Cash cash -> new CashPrize(cash.amount());
            case PrizeCommand.EventEntry entry -> new EventEntryPrize(entry.eventId(), resolveReferencedPrizeEvent(entry.eventId()));
        };
    }

    private MagicEvent resolveReferencedPrizeEvent(EventId id) {
        return eventRepository.findById(id)
                .orElseThrow(() -> new InvalidEventException("Prize event " + id.value() + " does not exist"))
                .event();
    }
}
