package com.stats.magicarena.api.event;

import java.math.BigDecimal;

public record WinCountProbabilityDto(int wins, BigDecimal probability) {
}
