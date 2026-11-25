package kr.twinfang.seoulit.config;

import java.util.List;
import org.springframework.boot.context.properties.ConfigurationProperties;

/**
 * 2차 확장 설정 묶음 (DEV-SPEC 11절): DB, 임베딩, 단가, 도시데이터 채움, 수집 한도, 대체 동작
 * application.yml `seoulit.*` > 환경변수(.env)에서 주입
 */
@ConfigurationProperties(prefix = "seoulit")
public record SeoulitExpansionProperties(
        Database database,
        Embedding embedding,
        Pricing pricing,
        Citydata citydata,
        Collection collection,
        Fallback fallback) {

    // EMBEDDING_MODEL 미지정 시 기본 모델 (768차원)
    private static final String DEFAULT_EMBEDDING_MODEL = "embeddinggemma:latest";
    // LLM_FALLBACK_MODEL 미지정 시 2차 모델
    private static final String DEFAULT_LLM_FALLBACK_MODEL = "claude-sonnet-5-5";

    public record Database(String url, String username, String password) {

        public boolean isConfigured() {
            return hasText(url);
        }
    }

    public record Embedding(
            String baseUrl, String apiKey, String model, int timeoutSeconds, int batchSize,
            int concurrentRequestCount) {

        public Embedding {
            model = hasText(model) ? model.trim() : DEFAULT_EMBEDDING_MODEL;
        }

        public boolean isConfigured() {
            return hasText(baseUrl);
        }
    }

    /**
     * 비용 계산 단가 (USD / 백만 토큰), 수작업 가정값(분 / 영상)
     */
    public record Pricing(
            double llmInputUsdPerMillionTokens,
            double llmOutputUsdPerMillionTokens,
            int manualMinutesPerVideoAssumption) {
    }

    public record Citydata(boolean isDemoFillEnabled) {
    }

    public record Collection(int youtubeVideoCountPerLanguage) {
    }

    /**
     * 대체 동작 설정: 2차 모델, 분석 시간 한도(초), 최근 결과 재사용 시간(초), 시연 입력 저장 결과 우선 여부
     */
    public record Fallback(
            String llmModel,
            int analysisDeadlineSeconds,
            int recentResultReuseSeconds,
            boolean isSavedResultPreferredForDemoInputs,
            List<String> demoInputVideoIds) {

        public Fallback {
            llmModel = hasText(llmModel) ? llmModel.trim() : DEFAULT_LLM_FALLBACK_MODEL;
            demoInputVideoIds = demoInputVideoIds == null ? List.of() : List.copyOf(demoInputVideoIds);
        }
    }

    private static boolean hasText(String text) {
        return text != null && !text.isBlank();
    }
}
