package kr.twinfang.seoulit.config;

import java.util.Collections;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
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

    /**
     * 수집 한도 (youtubeVideoCountPerLanguage: 언어별 영상 수 한도)
     */
    public record Collection(int youtubeVideoCountPerLanguage, Youtube youtube) {

        public Collection {
            youtube = youtube == null ? new Youtube(null, 0, 0) : youtube;
        }
    }

    /**
     * YouTube 수집 검색 설정: 언어별 여행 의도 검색어, 전체 영상 수 한도, 1회 수집의 검색 호출 수 한도
     * 검색 1회 = 할당량 100 단위 (일일 기본 10,000). 값이 없거나 0 이하면 기본값
     */
    public record Youtube(Map<String, List<String>> queriesByLanguage, int totalVideoCount, int maximumSearchCallCount) {

        private static final int DEFAULT_TOTAL_VIDEO_COUNT = 30;
        private static final int DEFAULT_MAXIMUM_SEARCH_CALL_COUNT = 9;

        public Youtube {
            queriesByLanguage = queriesByLanguage == null || queriesByLanguage.isEmpty()
                    ? buildDefaultQueriesByLanguage()
                    : copyInOrder(queriesByLanguage);
            totalVideoCount = totalVideoCount > 0 ? totalVideoCount : DEFAULT_TOTAL_VIDEO_COUNT;
            maximumSearchCallCount =
                    maximumSearchCallCount > 0 ? maximumSearchCallCount : DEFAULT_MAXIMUM_SEARCH_CALL_COUNT;
        }

        private static Map<String, List<String>> buildDefaultQueriesByLanguage() {
            Map<String, List<String>> defaultQueriesByLanguage = new LinkedHashMap<>();
            defaultQueriesByLanguage.put("en", List.of(
                    "Seoul travel", "Seoul cafe", "Seoul food", "things to do in Seoul", "Seoul hidden gems"));
            defaultQueriesByLanguage.put("ja", List.of("ソウル 旅行", "ソウル カフェ", "ソウル グルメ"));
            defaultQueriesByLanguage.put("zh", List.of("首尔 旅行", "首尔 咖啡", "首尔 美食"));
            return Collections.unmodifiableMap(defaultQueriesByLanguage);
        }

        // 설정에 적은 언어 순서 유지
        private static Map<String, List<String>> copyInOrder(Map<String, List<String>> queriesByLanguage) {
            Map<String, List<String>> orderedQueriesByLanguage = new LinkedHashMap<>();
            queriesByLanguage.forEach((language, queries) ->
                    orderedQueriesByLanguage.put(language, queries == null ? List.of() : List.copyOf(queries)));
            return Collections.unmodifiableMap(orderedQueriesByLanguage);
        }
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
