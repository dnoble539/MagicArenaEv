package com.stats.magicarena.infrastructure.persistence;

import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

interface MagicEventJpaRepository extends JpaRepository<MagicEventEntity, Long> {

    @EntityGraph(attributePaths = "prizes")
    List<MagicEventEntity> findAllByOrderByIdAsc();

    boolean existsByName(String name);
}
