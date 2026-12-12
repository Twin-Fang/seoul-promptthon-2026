package kr.twinfang.seoulit.inspiration;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.time.Duration;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Optional;
import java.util.Set;
import kr.twinfang.seoulit.analysis.AnalysisRepository;
import kr.twinfang.seoulit.analysis.InspirationCandidate;
import kr.twinfang.seoulit.common.ErrorCode;
import kr.twinfang.seoulit.common.SecureImageUrl;
import kr.twinfang.seoulit.common.SeoulitException;
import kr.twinfang.seoulit.liveinfo.LiveInfoCache;
import kr.twinfang.seoulit.visitseoul.VisitSeoulLanguages;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * 홈 추천 조회: 언어 확인 > 후보 집계 > 영상·채널 중복 정리 > 응답 JSON에서 장소 이름 읽기 > 최대 3건 (5분 보관)
 * 요청 언어로 저장된 결과만 사용 (다른 언어 이름·화면이 섞이지 않게)
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class InspirationService {

    // 응답 최대 건수
    static final int MAXIMUM_INSPIRATION_COUNT = 3;
    // 추천 조건: 장소 최소 수
    static final int MINIMUM_PLACE_COUNT = 2;
    // 후보 조회 상한 (영상·채널 중복, 이름 못 읽는 건으로 줄어드는 몫 포함)
    static final int CANDIDATE_FETCH_LIMIT = 60;
    // 라벨에 쓸 대표 장소 이름 최대 수
    static final int MAXIMUM_PLACE_NAME_COUNT = 3;
    private static final String DEFAULT_LANGUAGE = "en";
    private static final Duration CACHE_DURATION = Duration.ofMinutes(5);
    private static final String CACHE_KEY_PREFIX = "inspirations:";
    private static final String MATCHED_STATUS = "MATCHED";

    private final AnalysisRepository analysisRepository;
    private final LiveInfoCache liveInfoCache;
    private final ObjectMapper objectMapper;

    @Transactional(readOnly = true)
    public List<Inspiration> findInspirations(String requestedLanguage) {
        String language = resolveLanguage(requestedLanguage);
        String cacheKey = CACHE_KEY_PREFIX + language;
        List<Inspiration> cachedInspirations = liveInfoCache.find(cacheKey);
        if (cachedInspirations != null) {
            return cachedInspirations;
        }
        List<Inspiration> inspirations = chooseInspirations(language);
        liveInfoCache.put(cacheKey, inspirations, CACHE_DURATION);
        return inspirations;
    }

    private String resolveLanguage(String requestedLanguage) {
        if (requestedLanguage == null || requestedLanguage.isBlank()) {
            return DEFAULT_LANGUAGE;
        }
        return VisitSeoulLanguages.findSupportedLanguage(requestedLanguage)
                .orElseThrow(() -> new SeoulitException(ErrorCode.INVALID_INPUT, "language is not supported."));
    }

    private List<Inspiration> chooseInspirations(String language) {
        List<InspirationCandidate> candidates = analysisRepository.findInspirationCandidates(
                language, MINIMUM_PLACE_COUNT, PageRequest.of(0, CANDIDATE_FETCH_LIMIT));
        List<Inspiration> inspirations = new ArrayList<>();
        Set<Long> seenVideoIds = new HashSet<>();
        Set<String> seenChannelTitles = new HashSet<>();
        for (InspirationCandidate candidate : candidates) {
            if (inspirations.size() >= MAXIMUM_INSPIRATION_COUNT) {
                break;
            }
            // 영상당 1건, 채널 중복 회피 (채널 이름 모르면 영상으로만 구분)
            String channelKey = candidate.channelTitle() == null ? null : candidate.channelTitle().strip().toLowerCase(Locale.ROOT);
            if (seenVideoIds.contains(candidate.videoId()) || (channelKey != null && seenChannelTitles.contains(channelKey))) {
                continue;
            }
            Optional<Inspiration> inspiration = toInspiration(candidate);
            if (inspiration.isEmpty()) {
                continue;
            }
            seenVideoIds.add(candidate.videoId());
            if (channelKey != null) {
                seenChannelTitles.add(channelKey);
            }
            inspirations.add(inspiration.get());
        }
        return List.copyOf(inspirations);
    }

    // 저장된 응답에서 장소 이름 읽기 (공식 확인 장소 먼저, 같은 이름 중복 제외, 2곳 미만이면 제외)
    private Optional<Inspiration> toInspiration(InspirationCandidate candidate) {
        Optional<String> responseJson = analysisRepository.findById(candidate.analysisId())
                .map(analysis -> analysis.getResponseJson());
        if (responseJson.isEmpty()) {
            return Optional.empty();
        }
        try {
            JsonNode placeNodes = objectMapper.readTree(responseJson.get()).path("places");
            List<String> matchedNames = new ArrayList<>();
            List<String> otherNames = new ArrayList<>();
            Set<String> seenNames = new HashSet<>();
            for (JsonNode placeNode : placeNodes) {
                String displayName = placeNode.path("displayName").asText("").strip();
                if (displayName.isEmpty() || !seenNames.add(displayName.toLowerCase(Locale.ROOT))) {
                    continue;
                }
                boolean isMatched = MATCHED_STATUS.equals(placeNode.path("matchStatus").asText());
                (isMatched ? matchedNames : otherNames).add(displayName);
            }
            List<String> placeNames = new ArrayList<>(matchedNames);
            placeNames.addAll(otherNames);
            if (placeNames.size() < MINIMUM_PLACE_COUNT) {
                return Optional.empty();
            }
            return Optional.of(new Inspiration(
                    candidate.shareId(),
                    List.copyOf(placeNames.subList(0, Math.min(placeNames.size(), MAXIMUM_PLACE_NAME_COUNT))),
                    SecureImageUrl.from(candidate.thumbnailUrl()),
                    placeNames.size()));
        } catch (JsonProcessingException exception) {
            log.warn("[inspirations] skipped : response not readable id={}", candidate.analysisId());
            return Optional.empty();
        }
    }
}
