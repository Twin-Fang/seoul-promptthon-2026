package kr.twinfang.seoulit.config;

import kr.twinfang.seoulit.dashboard.AdminAuthInterceptor;
import lombok.RequiredArgsConstructor;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.config.annotation.CorsRegistry;
import org.springframework.web.servlet.config.annotation.InterceptorRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

/**
 * 웹 설정: CORS(프론트 출처 1곳), 대시보드 인증 인터셉터 등록
 */
@Configuration
@RequiredArgsConstructor
public class WebConfig implements WebMvcConfigurer {

    private static final String API_PATH_PATTERN = "/api/**";
    private static final String DASHBOARD_PATH_PATTERN = "/api/dashboard/**";
    // 인증 없이 열리는 대시보드 경로 2개: 인증 필요 여부 조회, 로그인
    private static final String[] DASHBOARD_PUBLIC_PATHS = {
        "/api/dashboard/auth-status", "/api/dashboard/login"
    };
    // 브라우저 사전 요청 결과 보관 시간 (1시간)
    private static final long CORS_MAX_AGE_SECONDS = 3600;

    private final SeoulitProperties seoulitProperties;
    private final AdminAuthInterceptor adminAuthInterceptor;

    @Override
    public void addCorsMappings(CorsRegistry registry) {
        registry.addMapping(API_PATH_PATTERN)
                .allowedOrigins(seoulitProperties.web().allowedOrigin())
                .allowedMethods("GET", "POST", "OPTIONS")
                .allowedHeaders("Content-Type", AdminAuthInterceptor.ADMIN_TOKEN_HEADER)
                .maxAge(CORS_MAX_AGE_SECONDS);
    }

    @Override
    public void addInterceptors(InterceptorRegistry registry) {
        registry.addInterceptor(adminAuthInterceptor)
                .addPathPatterns(DASHBOARD_PATH_PATTERN)
                .excludePathPatterns(DASHBOARD_PUBLIC_PATHS);
    }
}
