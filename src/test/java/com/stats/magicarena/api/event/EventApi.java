package com.stats.magicarena.api.event;

import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

final class EventApi {

    private final MockMvc mvc;

    EventApi(MockMvc mvc) {
        this.mvc = mvc;
    }

    ResultActions postEvent(String json) throws Exception {
        return postJson("/api/events", json);
    }

    String create(String json) throws Exception {
        return postEvent(json).andExpect(status().isCreated()).andReturn().getResponse().getHeader(HttpHeaders.LOCATION);
    }

    ResultActions calculate(long eventId, String json) throws Exception {
        return postJson("/api/events/" + eventId + "/calculations", json);
    }

    static long idOf(String location) {
        return Long.parseLong(location.substring(location.lastIndexOf('/') + 1));
    }

    private ResultActions postJson(String path, String json) throws Exception {
        return mvc.perform(post(path).contentType(MediaType.APPLICATION_JSON).content(json));
    }
}
