package kr.twinfang.seoulit.timeline;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.time.Duration;
import java.time.Instant;
import java.util.Optional;
import kr.twinfang.seoulit.analysis.AnalysisInputKey;
import kr.twinfang.seoulit.analysis.MatchStatus;
import kr.twinfang.seoulit.common.AnalysisCostLimiter;
import kr.twinfang.seoulit.common.SingleFlight;
import kr.twinfang.seoulit.config.SeoulitExpansionProperties;
import kr.twinfang.seoulit.video.VideoUrlParser;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

/**
 * 타임라인 화면의 바깥 계층: 저장 결과 확인 > (없으면) 호출 상한 확인 > 분석 > 확인된 장소가 있으면 저장
 * 같은 입력의 동시 요청은 1건
 */
@Slf4j
@Service
public class TimelineCacheService {

    private final TimelineService timelineService;
    private final TimelineCacheRepository timelineCacheRepository;
    private final AnalysisCostLimiter analysisCostLimiter;
    private final VideoUrlParser videoUrlParser;
    private final ObjectMapper objectMapper;
    private final Duration timeToLive;
    private final SingleFlight<TimelineResponse> singleFlight = new SingleFlight<>();

    public TimelineCacheService(
            TimelineService timelineService, TimelineCacheRepository timelineCacheRepository,
            AnalysisCostLimiter analysisCostLimiter, VideoUrlParser videoUrlParser, ObjectMapper objectMapper,
            SeoulitExpansionProperties expansionProperties) {
        this.timelineService = timelineService;
        this.timelineCacheRepository = timelineCacheRepository;
        this.analysisCostLimiter = analysisCostLimiter;
        this.videoUrlParser = videoUrlParser;
        this.objectMapper = objectMapper;
        this.timeToLive = Duration.ofSeconds(expansionProperties.fallback().recentResultReuseSeconds());
    }

    public TimelineResponse analyze(TimelineRequest timelineRequest, String clientKey) {
        Optional<String> inputKey = videoUrlParser.parseVideoId(timelineRequest.url())
                .map(videoId -> AnalysisInputKey.build(videoId, normalizeLanguage(timelineRequest.uiLanguage())));
        // 읽을 수 없는 링크: 검증 오류에 맡김
        if (inputKey.isEmpty()) {
            return timelineService.analyze(timelineRequest);
        }
        return singleFlight.run(
                inputKey.get(),
                () -> findSaved(inputKey.get()).orElseGet(() -> {
                    analysisCostLimiter.acquire(clientKey);
                    TimelineResponse response = timelineService.analyze(timelineRequest);
                    save(inputKey.get(), response);
                    return response;
                }),
                response -> response);
    }

    private String normalizeLanguage(String uiLanguage) {
        return uiLanguage == null || uiLanguage.isBlank() ? "en" : uiLanguage.strip().toLowerCase();
    }

    private Optional<TimelineResponse> findSaved(String inputKey) {
        return timelineCacheRepository.findById(inputKey)
                .filter(entry -> entry.getCreatedAt().plus(timeToLive).isAfter(Instant.now()))
                .flatMap(entry -> readResponse(entry.getResponseJson()));
    }

    private Optional<TimelineResponse> readResponse(String responseJson) {
        try {
            return Optional.of(objectMapper.readValue(responseJson, TimelineResponse.class));
        } catch (JsonProcessingException exception) {
            log.warn("[timeline cache] failed : saved response not readable");
            return Optional.empty();
        }
    }

    // 확인된 장소가 하나도 없으면 저장하지 않음 (데이터 서버 장애 결과가 남지 않게). 저장 실패는 응답에 영향 없음
    private void save(String inputKey, TimelineResponse response) {
        boolean hasMatchedPlace = response.places().stream()
                .anyMatch(place -> place.matchStatus() == MatchStatus.MATCHED);
        if (!hasMatchedPlace) {
            return;
        }
        try {
            timelineCacheRepository.save(TimelineCacheEntry.create(
                    inputKey, objectMapper.writeValueAsString(response.toStorableResponse())));
        } catch (JsonProcessingException | RuntimeException exception) {
            log.warn("[timeline cache] failed : response not saved");
        }
    }
}
