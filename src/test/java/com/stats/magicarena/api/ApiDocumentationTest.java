package com.stats.magicarena.api;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.test.web.servlet.MockMvc;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
class ApiDocumentationTest {

    @Autowired
    private MockMvc mvc;

    @Test
    void describesAllEndpointsWithTheirErrorResponses() throws Exception {
        mvc.perform(get("/v3/api-docs"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.info.title").value("Magic Arena EV"))
                .andExpect(jsonPath("$.paths['/api/events'].post.responses['201']").exists())
                .andExpect(jsonPath("$.paths['/api/events'].post.responses['400']").exists())
                .andExpect(jsonPath("$.paths['/api/events'].post.responses['409']").exists())
                .andExpect(jsonPath("$.paths['/api/events'].get.responses['200']").exists())
                .andExpect(jsonPath("$.paths['/api/events/{id}'].get.responses['404']").exists())
                .andExpect(jsonPath("$.paths['/api/events/{id}/calculations'].post.responses['200']").exists())
                .andExpect(jsonPath("$.paths['/api/events/{id}/calculations'].post.responses['400']").exists())
                .andExpect(jsonPath("$.paths['/api/events/{id}/calculations'].post.responses['404']").exists())
                .andExpect(jsonPath("$.paths['/api/events/{id}/calculations'].post.responses['422']").exists())
                .andExpect(jsonPath("$.components.schemas.CashPrizeDto").exists())
                .andExpect(jsonPath("$.components.schemas.EventEntryPrizeDto").exists());
    }

    @Test
    void servesSwaggerUi() throws Exception {
        mvc.perform(get("/swagger-ui/index.html")).andExpect(status().isOk());
    }
}
