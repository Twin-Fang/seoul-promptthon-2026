package kr.twinfang.seoulit.config;

import org.springframework.boot.context.properties.ConfigurationProperties;

/**
 * 서울릿 설정 묶음: 키, 모델, 타임아웃, 관심점수 가중치
 * application.yml `seoulit.*` > 환경변수(.env)에서 주입
 */
@ConfigurationProperties(prefix = "seoulit")
public record SeoulitProperties(
        Llm llm,
        Youtube youtube,
        SeoulOpenApi seoulOpenApi,
        VisitSeoul visitSeoul,
        Admin admin,
        InterestScore interestScore,
        Web web) {

    // LLM_MODEL 미지정 시 기본 모델
    private static final String DEFAULT_LLM_MODEL = "claude-opus-5-5";

    public record Llm(String apiKey, String model, int timeoutSeconds) {

        public Llm {
            model = hasText(model) ? model.trim() : DEFAULT_LLM_MODEL;
        }

        public boolean isConfigured() {
            return hasText(apiKey);
        }
    }

    public record Youtube(String apiKey, int timeoutSeconds) {

        public boolean isConfigured() {
            return hasText(apiKey);
        }
    }

    public record SeoulOpenApi(String key, int timeoutSeconds) {

        public boolean isConfigured() {
            return hasText(key);
        }
    }

    public record VisitSeoul(String endpointUrl, int timeoutSeconds) {
    }

    /**
     * 대시보드 인증 설정 (isPasswordRequired: 운영 배포용 강제 스위치, 켰는데 비밀번호가 없으면 대시보드 API가 503)
     */
    public record Admin(String password, boolean isPasswordRequired) {

        public boolean isPasswordConfigured() {
            return hasText(password);
        }

        // 강제 스위치가 켜졌는데 비밀번호가 없는 잘못된 배포 상태
        public boolean isPasswordMissingWhileRequired() {
            return isPasswordRequired && !isPasswordConfigured();
        }
    }

    public record InterestScore(
            double viewWeight, double likeWeight, double commentWeight, double travelerSubmittedBonus) {
    }

    public record Web(String allowedOrigin) {
    }

    private static boolean hasText(String text) {
        return text != null && !text.isBlank();
    }
}
