package kr.twinfang.seoulit.savedplace;

import java.time.Instant;
import java.util.Arrays;
import java.util.List;
import java.util.regex.Pattern;
import kr.twinfang.seoulit.analysis.AnalysisRepository;
import kr.twinfang.seoulit.common.ClientKeyResolver;
import kr.twinfang.seoulit.common.ErrorCode;
import kr.twinfang.seoulit.common.SeoulitException;
import kr.twinfang.seoulit.visitseoul.VisitSeoulLanguages;
import lombok.RequiredArgsConstructor;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;

/**
 * 하트 반영: 입력 검증 > 해제면 삭제 | 누름이면 중복 제외 > 상한 확인 > 저장
 */
@Service
@RequiredArgsConstructor
public class SavedPlaceService {

    // 브라우저가 만든 무작위 값 형식 (UUID 등)
    private static final Pattern CLIENT_TOKEN = Pattern.compile("[A-Za-z0-9-]{16,64}");
    private static final Pattern SHARE_ID = Pattern.compile("[A-Za-z0-9_-]{1,32}");
    private static final Pattern CONTROL_CHARACTER = Pattern.compile("\\p{Cntrl}");
    // 브라우저 1개가 눌러 둘 수 있는 하트 수
    static final int MAXIMUM_SAVED_PLACE_COUNT_PER_CLIENT = 200;

    private final SavedPlaceRepository savedPlaceRepository;
    private final AnalysisRepository analysisRepository;

    public void apply(SavedPlaceRequest request) {
        String clientHash = ClientKeyResolver.hash(requireClientToken(request.clientToken()));
        String placeName = requirePlaceName(request.placeName());
        if (request.isSaved() == null) {
            throw new SeoulitException(ErrorCode.INVALID_INPUT, "isSaved is required.");
        }
        if (!request.isSaved()) {
            savedPlaceRepository.deleteByClientHashAndPlaceName(clientHash, placeName);
            return;
        }
        save(clientHash, placeName, request);
    }

    /**
     * 내 하트의 출처 조회: 토큰 검증 > 해시 > 공유 ID 가 있는 것만 (자기 브라우저 값으로만 조회)
     */
    public List<SavedPlaceOriginResponse> findOrigins(SavedPlaceOriginsRequest request) {
        String clientHash = ClientKeyResolver.hash(requireClientToken(request == null ? null : request.clientToken()));
        return savedPlaceRepository.findByClientHashAndShareIdIsNotNullOrderByIdAsc(clientHash).stream()
                .map(saved -> new SavedPlaceOriginResponse(saved.getPlaceName(), saved.getShareId()))
                .toList();
    }

    private void save(String clientHash, String placeName, SavedPlaceRequest request) {
        SavedPlaceCategory category = requireCategory(request.category());
        if (savedPlaceRepository.existsByClientHashAndPlaceName(clientHash, placeName)) {
            return;
        }
        if (savedPlaceRepository.countByClientHash(clientHash) >= MAXIMUM_SAVED_PLACE_COUNT_PER_CLIENT) {
            throw new SeoulitException(ErrorCode.INVALID_INPUT, "Too many saved places.");
        }
        String uiLanguage = VisitSeoulLanguages.findSupportedLanguage(request.uiLanguage()).orElse(null);
        try {
            savedPlaceRepository.save(SavedPlace.create(
                    clientHash, placeName, category, findShareId(request.shareId()), uiLanguage, Instant.now()));
        } catch (DataIntegrityViolationException duplicate) {
            // 같은 하트가 동시에 들어옴: 이미 저장된 것으로 처리
        }
    }

    private String requireClientToken(String clientToken) {
        if (clientToken == null || !CLIENT_TOKEN.matcher(clientToken).matches()) {
            throw new SeoulitException(ErrorCode.INVALID_INPUT, "The client token is invalid.");
        }
        return clientToken;
    }

    private String requirePlaceName(String placeName) {
        String trimmed = placeName == null ? "" : placeName.strip();
        if (trimmed.isEmpty() || trimmed.length() > SavedPlace.PLACE_NAME_MAX_LENGTH
                || CONTROL_CHARACTER.matcher(trimmed).find()) {
            throw new SeoulitException(ErrorCode.INVALID_INPUT, "The place name is invalid.");
        }
        return trimmed;
    }

    private SavedPlaceCategory requireCategory(String category) {
        return Arrays.stream(SavedPlaceCategory.values())
                .filter(value -> value.name().equals(category))
                .findFirst()
                .orElseThrow(() -> new SeoulitException(ErrorCode.INVALID_INPUT, "The category is unknown."));
    }

    // 실제로 있는 분석의 공유 ID 만 남김
    private String findShareId(String shareId) {
        if (shareId == null || !SHARE_ID.matcher(shareId).matches()) {
            return null;
        }
        return analysisRepository.findByShareId(shareId).isPresent() ? shareId : null;
    }
}
