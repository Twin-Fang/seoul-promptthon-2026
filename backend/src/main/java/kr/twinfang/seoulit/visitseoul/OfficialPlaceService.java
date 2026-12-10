package kr.twinfang.seoulit.visitseoul;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ObjectNode;
import java.time.Duration;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.concurrent.ConcurrentHashMap;
import kr.twinfang.seoulit.calllog.CallTrace;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

/**
 * S5 공식 상세: 캐시 확인(base_id 기준 24시간) > get_content_detail > 언어판 누락 계산 > 저장
 * 조회 실패 시 대체 순서: 기한 지난 캐시 > 검색 색인의 공식 정보
 * 요청 언어판과 한국어판 2개를 받아 둠 (대시보드 표시 이름은 한국어 우선)
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class OfficialPlaceService {

    private static final Duration CACHE_DURATION = Duration.ofHours(24);

    private final VisitSeoulMcpClient visitSeoulMcpClient;
    private final OfficialPlaceRepository officialPlaceRepository;
    private final ObjectMapper objectMapper;
    // 같은 장소 동시 저장 방지용 잠금 (base_id 추정값 기준)
    private final Map<String, Object> lockByBaseId = new ConcurrentHashMap<>();

    /**
     * 콘텐츠 ID 1건의 공식 정보 (상세를 못 받으면 빈 값)
     */
    public Optional<ResolvedOfficialPlace> resolveOfficialPlace(
            String contentId, String language, CallTrace callTrace) {
        String estimatedBaseId = ContentIdParser.toBaseId(contentId);
        synchronized (lockByBaseId.computeIfAbsent(estimatedBaseId, key -> new Object())) {
            Optional<ResolvedOfficialPlace> cachedPlace = findFreshCache(estimatedBaseId, language);
            if (cachedPlace.isPresent()) {
                return cachedPlace;
            }
            Optional<ResolvedOfficialPlace> fetchedPlace = fetchAndStore(contentId, language, callTrace);
            return fetchedPlace.isPresent() ? fetchedPlace : findStaleCache(estimatedBaseId, language);
        }
    }

    /**
     * 대조된 후보 1건의 공식 정보 (상세를 못 받으면 검색 색인의 값으로 대체, #65)
     */
    public Optional<ResolvedOfficialPlace> resolveOfficialPlace(
            OfficialCandidate candidate, String language, CallTrace callTrace) {
        return resolveOfficialPlace(candidate.contentId(), language, callTrace)
                .or(() -> Optional.of(resolveFromIndexedCandidate(candidate)));
    }

    // 처음 보는 장소만 저장 (기존 저장값은 덮어쓰지 않음)
    private ResolvedOfficialPlace resolveFromIndexedCandidate(OfficialCandidate candidate) {
        String baseId = ContentIdParser.toBaseId(candidate.contentId());
        synchronized (lockByBaseId.computeIfAbsent(baseId, key -> new Object())) {
            OfficialPlace officialPlace = officialPlaceRepository.findByBaseId(baseId)
                    .orElseGet(() -> {
                        OfficialPlace newPlace = OfficialPlace.create(baseId);
                        newPlace.applyIndexedCandidate(candidate);
                        return officialPlaceRepository.save(newPlace);
                    });
            log.warn("[fallback] indexed official candidate used : base_id={}", baseId);
            return new ResolvedOfficialPlace(officialPlace, OfficialPlaceView.fromCandidate(candidate));
        }
    }

    // 상세 조회 실패 시 대체: 기한 지난 캐시라도 사용 (요청 언어판 > 한국어판 > 영어판)
    private Optional<ResolvedOfficialPlace> findStaleCache(String baseId, String language) {
        Optional<OfficialPlace> cachedPlace = officialPlaceRepository.findByBaseId(baseId);
        if (cachedPlace.isEmpty()) {
            return Optional.empty();
        }
        ObjectNode detailByLanguage = readDetailByLanguage(cachedPlace.get());
        for (String candidateLanguage : List.of(language, VisitSeoulLanguages.KOREAN, VisitSeoulLanguages.ENGLISH)) {
            JsonNode cachedDetail = detailByLanguage.path(candidateLanguage);
            if (cachedDetail.isObject()) {
                log.warn("[fallback] cached official detail used : base_id={} language={}", baseId, candidateLanguage);
                return Optional.of(
                        new ResolvedOfficialPlace(cachedPlace.get(), OfficialPlaceView.fromDetail(cachedDetail)));
            }
        }
        return Optional.empty();
    }

    private Optional<ResolvedOfficialPlace> findFreshCache(String baseId, String language) {
        Optional<OfficialPlace> cachedPlace = officialPlaceRepository.findByBaseId(baseId);
        if (cachedPlace.isEmpty() || !isCacheFresh(cachedPlace.get())) {
            return Optional.empty();
        }
        JsonNode cachedDetail = readDetailByLanguage(cachedPlace.get()).path(language);
        if (!cachedDetail.isObject()) {
            return Optional.empty();
        }
        return Optional.of(new ResolvedOfficialPlace(cachedPlace.get(), OfficialPlaceView.fromDetail(cachedDetail)));
    }

    // 상세 조회 (요청 언어판 > 한국어판) 후 저장
    private Optional<ResolvedOfficialPlace> fetchAndStore(String contentId, String language, CallTrace callTrace) {
        Optional<JsonNode> requestedDetail = visitSeoulMcpClient.fetchContentDetail(contentId, language, callTrace);
        if (requestedDetail.isEmpty()) {
            return Optional.empty();
        }
        OfficialPlaceView requestedView = OfficialPlaceView.fromDetail(requestedDetail.get());
        if (requestedView.baseId() == null) {
            return Optional.empty();
        }
        JsonNode koreanDetail = VisitSeoulLanguages.KOREAN.equals(language)
                ? requestedDetail.get()
                : fetchKoreanDetail(requestedDetail.get(), callTrace);
        OfficialPlace officialPlace = officialPlaceRepository.findByBaseId(requestedView.baseId())
                .orElseGet(() -> OfficialPlace.create(requestedView.baseId()));
        ObjectNode detailByLanguage = isCacheFresh(officialPlace)
                ? readDetailByLanguage(officialPlace)
                : objectMapper.createObjectNode();
        detailByLanguage.set(language, requestedDetail.get());
        if (koreanDetail != null) {
            detailByLanguage.set(VisitSeoulLanguages.KOREAN, koreanDetail);
        }
        officialPlace.applyDetail(
                requestedView,
                requestedDetail.get().path("categoryGroup").asText(null),
                koreanDetail == null ? null : koreanDetail.path("title").asText(null),
                VisitSeoulLanguages.ENGLISH.equals(language) ? requestedView.title() : null,
                writeJson(detailByLanguage));
        return Optional.of(new ResolvedOfficialPlace(officialPlaceRepository.save(officialPlace), requestedView));
    }

    // 한국어판 ID는 langCids.ko에서 가져옴 (없거나 실패하면 null)
    private JsonNode fetchKoreanDetail(JsonNode requestedDetail, CallTrace callTrace) {
        String koreanContentId = requestedDetail.path("langCids").path(VisitSeoulLanguages.KOREAN).asText("");
        if (koreanContentId.isBlank()) {
            return null;
        }
        return visitSeoulMcpClient
                .fetchContentDetail(koreanContentId, VisitSeoulLanguages.KOREAN, callTrace)
                .orElse(null);
    }

    private boolean isCacheFresh(OfficialPlace officialPlace) {
        return officialPlace.getCachedAt() != null
                && officialPlace.getCachedAt().plus(CACHE_DURATION).isAfter(Instant.now());
    }

    private ObjectNode readDetailByLanguage(OfficialPlace officialPlace) {
        String detailJsonByLanguage = officialPlace.getDetailJsonByLanguage();
        if (detailJsonByLanguage == null || detailJsonByLanguage.isBlank()) {
            return objectMapper.createObjectNode();
        }
        try {
            JsonNode parsedDetail = objectMapper.readTree(detailJsonByLanguage);
            return parsedDetail.isObject() ? (ObjectNode) parsedDetail : objectMapper.createObjectNode();
        } catch (JsonProcessingException exception) {
            log.warn("[official place] failed : cached detail is not json base_id={}", officialPlace.getBaseId());
            return objectMapper.createObjectNode();
        }
    }

    private String writeJson(ObjectNode detailByLanguage) {
        try {
            return objectMapper.writeValueAsString(detailByLanguage);
        } catch (JsonProcessingException exception) {
            throw new IllegalStateException("Failed to serialize official place detail", exception);
        }
    }
}
