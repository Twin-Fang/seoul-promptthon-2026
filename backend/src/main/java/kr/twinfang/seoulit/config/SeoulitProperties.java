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
        InterestScore interestScore,
        Web web) {

    // LLM_MODEL 미지정 시 기본 모델
    private static final String DEFAULT_LLM_MODEL = "claude-sonnet-5-5";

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

    // 서울릿 데이터 서버 MCP (token이 비면 인증 헤더 생략)
    public record VisitSeoul(String endpointUrl, String token, int timeoutSeconds) {

        public boolean hasToken() {
            return hasText(token);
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
