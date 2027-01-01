package com.stats.magicarena.api;

import io.swagger.v3.oas.annotations.OpenAPIDefinition;
import io.swagger.v3.oas.annotations.info.Info;
import org.springframework.context.annotation.Configuration;

@Configuration
@OpenAPIDefinition(info = @Info(
        title = "Magic Arena EV",
        version = "1.0",
        description = "Expected-value calculator for Magic: The Gathering Arena events. "
                + "Errors are returned as Problem Details (application/problem+json)."))
class ApiDocumentationConfiguration {
}
