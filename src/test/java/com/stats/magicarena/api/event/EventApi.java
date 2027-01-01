package com.stats.magicarena.api.event;

import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

final class EventApi {

    private final MockMvc mvc;

    EventApi(MockMvc mvc) {
        this.mvc = mvc;
    }

    ResultActions postEvent(String json) throws Exception {
        return mvc.perform(post("/api/events").contentType(MediaType.APPLICATION_JSON).content(json));
    }

    String create(String json) throws Exception {
        return postEvent(json).andExpect(status().isCreated()).andReturn().getResponse().getHeader(HttpHeaders.LOCATION);
    }

    ResultActions evaluate(long eventId, String winProbability) throws Exception {
        return mvc.perform(get("/api/events/{id}/evaluation", eventId).param("winProbability", winProbability));
    }

    static long idOf(String location) {
        return Long.parseLong(location.substring(location.lastIndexOf('/') + 1));
    }
}
