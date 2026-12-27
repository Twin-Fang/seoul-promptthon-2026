package kr.twinfang.seoulit.inspiration;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.time.Duration;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Objects;
import java.util.Optional;
import java.util.Set;
import java.util.concurrent.atomic.AtomicBoolean;
import kr.twinfang.seoulit.analysis.AnalysisRepository;
import kr.twinfang.seoulit.analysis.InspirationCandidate;
import kr.twinfang.seoulit.common.ErrorCode;
import kr.twinfang.seoulit.common.SecureImageUrl;
import kr.twinfang.seoulit.common.SeoulitException;
import kr.twinfang.seoulit.liveinfo.LiveInfoCache;
import kr.twinfang.seoulit.nearby.NearbyNameLocalizer;
import kr.twinfang.seoulit.placelanguage.PlaceNameSources;
import kr.twinfang.seoulit.visitseoul.VisitSeoulLanguages;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * 홈 추천 조회: 언어 확인 > 후보 집계 > 영상·채널 중복 정리 > 응답 JSON에서 장소 이름 읽기 > 최대 3건 (5분 보관)
 * 요청 언어로 저장된 결과만 사용, 장소 이름은 결과 화면과 같은 규칙(화면 언어 > 번역 > 영어 > 한국어)으로 선택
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
    // 이름 번역이 뒤에서 진행 중인 응답은 짧게만 보관 (번역이 끝나면 곧 바뀌도록)
    private static final Duration PENDING_TRANSLATION_CACHE_DURATION = Duration.ofSeconds(15);
    private static final String CACHE_KEY_PREFIX = "inspirations:";
    private static final String MATCHED_STATUS = "MATCHED";

    private final AnalysisRepository analysisRepository;
    private final LiveInfoCache liveInfoCache;
    private final ObjectMapper objectMapper;
    private final NearbyNameLocalizer nearbyNameLocalizer;

    @Transactional(readOnly = true)
    public List<Inspiration> findInspirations(String requestedLanguage) {
        String language = resolveLanguage(requestedLanguage);
        String cacheKey = CACHE_KEY_PREFIX + language;
        List<Inspiration> cachedInspirations = liveInfoCache.find(cacheKey);
        if (cachedInspirations != null) {
            return cachedInspirations;
        }
        AtomicBoolean hasPendingTranslation = new AtomicBoolean(false);
        List<Inspiration> inspirations = chooseInspirations(language, hasPendingTranslation);
        liveInfoCache.put(cacheKey, inspirations,
                hasPendingTranslation.get() ? PENDING_TRANSLATION_CACHE_DURATION : CACHE_DURATION);
        return inspirations;
    }

    private String resolveLanguage(String requestedLanguage) {
        if (requestedLanguage == null || requestedLanguage.isBlank()) {
            return DEFAULT_LANGUAGE;
        }
        return VisitSeoulLanguages.findSupportedLanguage(requestedLanguage)
                .orElseThrow(() -> new SeoulitException(ErrorCode.INVALID_INPUT, "language is not supported."));
    }

    private List<Inspiration> chooseInspirations(String language, AtomicBoolean hasPendingTranslation) {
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
            Optional<Inspiration> inspiration = toInspiration(candidate, language, hasPendingTranslation);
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
    private Optional<Inspiration> toInspiration(
            InspirationCandidate candidate, String language, AtomicBoolean hasPendingTranslation) {
        Optional<String> responseJson = analysisRepository.findById(candidate.analysisId())
                .map(analysis -> analysis.getResponseJson());
        if (responseJson.isEmpty()) {
            return Optional.empty();
        }
        try {
            List<JsonNode> placeNodes = new ArrayList<>();
            objectMapper.readTree(responseJson.get()).path("places").forEach(placeNodes::add);
            List<PlaceNameSources> nameSources = placeNodes.stream().map(InspirationService::toNameSources).toList();
            Map<String, String> translatedNameByKoreanName =
                    findTranslatedNames(nameSources, language, hasPendingTranslation);
            List<String> matchedNames = new ArrayList<>();
            List<String> otherNames = new ArrayList<>();
            Set<String> seenNames = new HashSet<>();
            for (int placeIndex = 0; placeIndex < placeNodes.size(); placeIndex++) {
                JsonNode placeNode = placeNodes.get(placeIndex);
                // 이름은 결과 화면과 같은 규칙 하나로 선택 (화면 언어 > 번역 > 영어 > 한국어)
                String displayName = nameSources.get(placeIndex)
                        .pickDisplayName(language, translatedNameByKoreanName).strip();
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

    // 저장된 장소 이름 > 번역이 필요한 한국어 이름의 저장된 번역 (응답을 늦추지 않으려고 저장된 것만, 없는 이름은 뒤에서 번역하고 짧게 보관)
    private Map<String, String> findTranslatedNames(
            List<PlaceNameSources> nameSources, String language, AtomicBoolean hasPendingTranslation) {
        List<String> koreanNames = nameSources.stream()
                .map(sources -> sources.findKoreanNameToTranslate(language))
                .filter(Objects::nonNull)
                .distinct()
                .toList();
        if (koreanNames.isEmpty()) {
            return Map.of();
        }
        try {
            Map<String, String> translatedNameByKoreanName = nearbyNameLocalizer.findStoredNamesOrQueue(koreanNames, language);
            if (translatedNameByKoreanName.size() < koreanNames.size()) {
                hasPendingTranslation.set(true);
            }
            return translatedNameByKoreanName;
        } catch (RuntimeException failure) {
            // 이름 번역 조회 실패가 추천을 막지 않음 (영어 > 한국어 순으로 선택)
            log.warn("[inspirations] name translation skipped : {}", failure.getClass().getSimpleName());
            return Map.of();
        }
    }

    // 저장된 장소 JSON > 이름을 고를 재료 (공식 정보의 언어별 이름과 있는 언어판 포함)
    private static PlaceNameSources toNameSources(JsonNode placeNode) {
        Map<String, String> titleByLanguage = new HashMap<>();
        placeNode.path("official").path("extras").path("titles").forEach(titleNode -> {
            String title = titleNode.path("title").asText("").strip();
            String titleLanguage = titleNode.path("language").asText("");
            if (!title.isEmpty() && !titleLanguage.isEmpty()) {
                titleByLanguage.putIfAbsent(titleLanguage, title);
            }
        });
        List<String> availableLanguages = new ArrayList<>();
        placeNode.path("official").path("availableLanguages").forEach(languageNode -> availableLanguages.add(languageNode.asText()));
        return new PlaceNameSources(
                placeNode.path("displayName").asText("").strip(), placeNode.path("nameOriginal").asText(null),
                titleByLanguage, availableLanguages);
    }
}
