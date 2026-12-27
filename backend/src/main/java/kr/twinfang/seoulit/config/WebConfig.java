package kr.twinfang.seoulit.config;

import lombok.RequiredArgsConstructor;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.config.annotation.CorsRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

/**
 * 웹 설정: CORS(프론트 출처 1곳)
 */
@Configuration
@RequiredArgsConstructor
public class WebConfig implements WebMvcConfigurer {

    private static final String API_PATH_PATTERN = "/api/**";
    // 브라우저 사전 요청 결과 보관 시간 (1시간)
    private static final long CORS_MAX_AGE_SECONDS = 3600;

    private final SeoulitProperties seoulitProperties;

    @Override
    public void addCorsMappings(CorsRegistry registry) {
        registry.addMapping(API_PATH_PATTERN)
                .allowedOrigins(seoulitProperties.web().allowedOrigin())
                .allowedMethods("GET", "POST", "PUT", "DELETE", "OPTIONS")
                .allowedHeaders("Content-Type")
                .maxAge(CORS_MAX_AGE_SECONDS);
    }
}
