package kr.twinfang.seoulit.profile;

import java.util.List;
import java.util.Set;
import kr.twinfang.seoulit.common.DuplicateRequestFilter;
import kr.twinfang.seoulit.common.ErrorCode;
import kr.twinfang.seoulit.common.SeoulitException;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * 익명 프로필 저장: 동의 확인 > 허용 값 검증 > 반복 요청 제외 > 저장
 */
@Service
@RequiredArgsConstructor
public class AnonymousProfileService {

    // 허용 값: frontend/src/features/profile/travelerProfile.ts 와 같이 바꿔야 함
    private static final Set<String> COUNTRY_CODES = Set.of("JP", "CN", "TW", "HK", "US", "TH", "VN", "PH", "ID",
            "MY", "SG", "IN", "AU", "CA", "GB", "FR", "DE", "ES", "IT", "RU", "MN", "KR");
    private static final Set<String> AGE_GROUPS =
            Set.of("teens", "twenties", "thirties", "forties", "fifties", "sixtiesPlus");
    private static final Set<String> GENDERS = Set.of("female", "male", "undisclosed");
    private static final Set<String> INTERESTS =
            Set.of("food", "cafe", "history", "kCulture", "shopping", "nightView", "market", "performance");
    private static final Set<String> TRAVEL_CONDITIONS = Set.of("avoidCrowds", "stepFree", "budget", "indoor");
    static final String LIST_DELIMITER = ",";

    private final AnonymousProfileRepository anonymousProfileRepository;
    private final DuplicateRequestFilter duplicateRequestFilter;

    @Transactional
    public void save(AnonymousProfileRequest profileRequest, String clientKey) {
        AnonymousProfile anonymousProfile = toAnonymousProfile(profileRequest);
        if (duplicateRequestFilter.isFirstRequest(clientKey, "profile:" + profileRequest)) {
            anonymousProfileRepository.save(anonymousProfile);
        }
    }

    // 검증 (동의, 허용 값, 빈 프로필) > 저장 형태
    AnonymousProfile toAnonymousProfile(AnonymousProfileRequest profileRequest) {
        if (!Boolean.TRUE.equals(profileRequest.isConsentGiven())) {
            throw new SeoulitException(ErrorCode.INVALID_INPUT, "Consent is required.");
        }
        String countryCode = requireAllowed(COUNTRY_CODES, profileRequest.countryCode());
        String ageGroup = requireAllowed(AGE_GROUPS, profileRequest.ageGroup());
        String gender = requireAllowed(GENDERS, profileRequest.gender());
        String interests = joinAllowed(INTERESTS, profileRequest.interests());
        String conditions = joinAllowed(TRAVEL_CONDITIONS, profileRequest.conditions());
        if (countryCode == null && ageGroup == null && gender == null && interests == null && conditions == null) {
            throw new SeoulitException(ErrorCode.INVALID_INPUT, "The profile is empty.");
        }
        return AnonymousProfile.create(countryCode, ageGroup, gender, interests, conditions);
    }

    // 값 없음은 허용, 목록에 없는 값은 거부
    private String requireAllowed(Set<String> allowedValues, String value) {
        if (value != null && !allowedValues.contains(value)) {
            throw new SeoulitException(ErrorCode.INVALID_INPUT, "The profile has an unknown value.");
        }
        return value;
    }

    // 중복 제거 > 쉼표 구분 (비면 null)
    private String joinAllowed(Set<String> allowedValues, List<String> values) {
        if (values == null || values.isEmpty()) {
            return null;
        }
        if (values.stream().anyMatch(value -> value == null || !allowedValues.contains(value))) {
            throw new SeoulitException(ErrorCode.INVALID_INPUT, "The profile has an unknown value.");
        }
        return String.join(LIST_DELIMITER, values.stream().distinct().toList());
    }
}
