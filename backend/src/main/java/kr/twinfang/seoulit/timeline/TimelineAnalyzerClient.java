package kr.twinfang.seoulit.timeline;

import java.util.Map;
import kr.twinfang.seoulit.common.ErrorCode;
import kr.twinfang.seoulit.common.LogTextSanitizer;
import kr.twinfang.seoulit.common.SeoulitException;
import kr.twinfang.seoulit.config.RestClientFactory;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientResponseException;

/**
 * 영상 분석 서버(ai/) 호출: POST {주소}/analyze {url} > 구간 목록 (X-API-Key 헤더)
 */
@Slf4j
@Component
public class TimelineAnalyzerClient {

    private static final String API_KEY_HEADER = "X-API-Key";
    private static final String MESSAGE_ANALYZER_NOT_CONFIGURED = "The video analyzer server is not configured.";
    private static final String MESSAGE_ANALYZER_FAILED = "Could not analyze this video. Check the link and try again.";

    private final TimelineProperties timelineProperties;
    private final RestClient restClient;

    public TimelineAnalyzerClient(TimelineProperties timelineProperties) {
        this.timelineProperties = timelineProperties;
        this.restClient = RestClientFactory.createRestClient(timelineProperties.analyzerTimeoutSeconds());
    }

    public AnalyzerResult analyze(String videoUrl) {
        if (!timelineProperties.isAnalyzerConfigured()) {
            throw new SeoulitException(ErrorCode.EXTERNAL_KEY_REQUIRED, MESSAGE_ANALYZER_NOT_CONFIGURED);
        }
        try {
            AnalyzerResult result = restClient.post()
                    .uri(timelineProperties.analyzerBaseUrl() + "/analyze")
                    .header(API_KEY_HEADER, timelineProperties.analyzerApiKey())
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(Map.of("url", videoUrl))
                    .retrieve()
                    .body(AnalyzerResult.class);
            if (result == null || result.segments() == null) {
                throw new SeoulitException(ErrorCode.LLM_FAILED, MESSAGE_ANALYZER_FAILED);
            }
            return result;
        } catch (RestClientResponseException exception) {
            // 400: 지원하지 않는 링크·긴 영상, 그 외: 분석 서버 장애
            log.warn("[timeline analyzer] failed {} : {}", exception.getStatusCode().value(),
                    LogTextSanitizer.sanitize(exception.getResponseBodyAsString()));
            ErrorCode errorCode = exception.getStatusCode().value() == 400 ? ErrorCode.INVALID_INPUT : ErrorCode.LLM_FAILED;
            throw new SeoulitException(errorCode, MESSAGE_ANALYZER_FAILED, exception);
        } catch (RuntimeException exception) {
            if (exception instanceof SeoulitException seoulitException) {
                throw seoulitException;
            }
            log.warn("[timeline analyzer] unreachable : {}", LogTextSanitizer.sanitize(exception.getMessage()));
            throw new SeoulitException(ErrorCode.LLM_FAILED, MESSAGE_ANALYZER_FAILED, exception);
        }
    }
}
