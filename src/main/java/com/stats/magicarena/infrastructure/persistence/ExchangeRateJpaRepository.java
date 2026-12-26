package com.stats.magicarena.infrastructure.persistence;

import org.springframework.data.jpa.repository.JpaRepository;

interface ExchangeRateJpaRepository extends JpaRepository<ExchangeRateEntity, ExchangeRateId> {
}
