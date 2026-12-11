package kr.twinfang.seoulit.admin;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import kr.twinfang.seoulit.config.SeoulitProperties;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;

/**
 * ADMIN_PASSWORD 미설정: 로그인 거부 (fail closed)
 */
@WebMvcTest(controllers = AdminController.class, properties = "seoulit.admin.password=")
@Import({AdminSessionTokenService.class, AdminLoginRateLimiter.class})
@EnableConfigurationProperties(SeoulitProperties.class)
class AdminNotConfiguredTest {

    @Autowired
    private MockMvc mockMvc;

    @Test
    void 빈_비밀번호로도_로그인할_수_없음() throws Exception {
        mockMvc.perform(post("/api/admin/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"username\":\"admin\",\"password\":\"\"}"))
                .andExpect(status().isServiceUnavailable());
    }
}
