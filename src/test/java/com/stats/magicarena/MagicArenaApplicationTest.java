package com.stats.magicarena;

import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;

import static org.assertj.core.api.Assertions.assertThatCode;

@SpringBootTest
class MagicArenaApplicationTest {

    @Test
    void contextLoads() {
    }

    @Test
    void mainStartsApplication() {
        assertThatCode(() -> MagicArenaApplication.main(new String[]{"--server.port=0"})).doesNotThrowAnyException();
    }
}
