package com.stats.magicarena.api.event;

import java.math.BigDecimal;
import java.math.RoundingMode;

final class Decimals {

    private Decimals() {
    }

    static BigDecimal normalized(BigDecimal value) {
        BigDecimal stripped = value.stripTrailingZeros();
        return stripped.scale() < 0 ? stripped.setScale(0) : stripped;
    }

    static BigDecimal rounded(BigDecimal value, int scale) {
        return normalized(value.setScale(scale, RoundingMode.HALF_UP));
    }
}
