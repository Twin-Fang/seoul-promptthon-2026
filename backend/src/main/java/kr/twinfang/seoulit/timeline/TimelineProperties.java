package kr.twinfang.seoulit.timeline;

import org.springframework.boot.context.properties.ConfigurationProperties;

/**
 * 타임라인 설정: 분석 서버 주소·키, 분석 서버 응답 대기(초), 구간 읽기 동시 호출 수
 * application.yml `seoulit.timeline.*` > 환경변수(.env)에서 주입
 */
@ConfigurationProperties(prefix = "seoulit.timeline")
public record TimelineProperties(
        String analyzerBaseUrl, String analyzerApiKey, int analyzerTimeoutSeconds, int readingConcurrency) {

    private static final int DEFAULT_ANALYZER_TIMEOUT_SECONDS = 180;
    private static final int DEFAULT_READING_CONCURRENCY = 6;

    public TimelineProperties {
        analyzerBaseUrl = analyzerBaseUrl == null ? "" : analyzerBaseUrl.strip().replaceAll("/+$", "");
        analyzerApiKey = analyzerApiKey == null ? "" : analyzerApiKey.strip();
        analyzerTimeoutSeconds = analyzerTimeoutSeconds > 0 ? analyzerTimeoutSeconds : DEFAULT_ANALYZER_TIMEOUT_SECONDS;
        readingConcurrency = readingConcurrency > 0 ? readingConcurrency : DEFAULT_READING_CONCURRENCY;
    }

    public boolean isAnalyzerConfigured() {
        return !analyzerBaseUrl.isEmpty();
    }
}
