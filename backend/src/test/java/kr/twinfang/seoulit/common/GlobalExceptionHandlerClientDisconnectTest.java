package kr.twinfang.seoulit.common;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.io.IOException;
import org.apache.catalina.connector.ClientAbortException;
import org.junit.jupiter.api.Test;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.context.request.async.AsyncRequestNotUsableException;

/**
 * 연결 끊김 처리 검증: 끊김 예외는 응답 본문 없이 끝내고, 진짜 서버 오류는 그대로 500
 */
class GlobalExceptionHandlerClientDisconnectTest {

    private final MockMvc mockMvc = MockMvcBuilders.standaloneSetup(new ThrowingController())
            .setControllerAdvice(new GlobalExceptionHandler())
            .build();

    @Test
    void asyncRequestNotUsableException_doesNotWriteErrorResponse() throws Exception {
        String responseBody = mockMvc.perform(get("/test/async-not-usable"))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();

        assertThat(responseBody).isEmpty();
    }

    @Test
    void clientAbortException_doesNotWriteErrorResponse() throws Exception {
        String responseBody = mockMvc.perform(get("/test/client-abort"))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();

        assertThat(responseBody).isEmpty();
    }

    @Test
    void wrappedBrokenPipe_isTreatedAsClientDisconnect() throws Exception {
        String responseBody = mockMvc.perform(get("/test/wrapped-broken-pipe"))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();

        assertThat(responseBody).isEmpty();
    }

    @Test
    void unexpectedException_stillReturnsInternalError() throws Exception {
        mockMvc.perform(get("/test/unexpected")).andExpect(status().isInternalServerError());
    }

    @Test
    void ioExceptionWithOtherMessage_isNotClientDisconnect() {
        assertThat(GlobalExceptionHandler.isClientDisconnect(new IOException("disk full"))).isFalse();
        assertThat(GlobalExceptionHandler.isClientDisconnect(new IOException("Connection reset by peer"))).isTrue();
    }

    @RestController
    static class ThrowingController {

        @GetMapping("/test/async-not-usable")
        String throwAsyncNotUsable() throws Exception {
            throw new AsyncRequestNotUsableException("ServletOutputStream failed to write");
        }

        @GetMapping("/test/client-abort")
        String throwClientAbort() throws Exception {
            throw new ClientAbortException(new IOException("Broken pipe"));
        }

        @GetMapping("/test/wrapped-broken-pipe")
        String throwWrappedBrokenPipe() {
            throw new IllegalStateException("write failed", new IOException("Broken pipe"));
        }

        @GetMapping("/test/unexpected")
        String throwUnexpected() {
            throw new IllegalStateException("boom");
        }
    }
}
