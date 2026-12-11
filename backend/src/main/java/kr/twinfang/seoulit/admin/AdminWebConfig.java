package kr.twinfang.seoulit.admin;

import lombok.RequiredArgsConstructor;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.config.annotation.InterceptorRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

/**
 * 관리자 경로 잠금: /api/admin/** 전체, 예외 2개 (상태 확인, 로그인)
 */
@Configuration
@EnableConfigurationProperties(AdminProperties.class)
@RequiredArgsConstructor
public class AdminWebConfig implements WebMvcConfigurer {

    private static final String ADMIN_PATH_PATTERN = "/api/admin/**";

    private final AdminAccessInterceptor adminAccessInterceptor;

    @Override
    public void addInterceptors(InterceptorRegistry registry) {
        registry.addInterceptor(adminAccessInterceptor)
                .addPathPatterns(ADMIN_PATH_PATTERN)
                // auth-status: 배포 워크플로 상태 확인 (PROJECT-SPRING-SIMPLE-CICD.yaml)
                .excludePathPatterns("/api/admin/auth-status", "/api/admin/login");
    }
}
