package kr.twinfang.seoulit.profile;

import java.util.List;

/**
 * 익명 프로필 저장 요청 (모든 항목 선택 사항, 동의 표시는 필수)
 */
public record AnonymousProfileRequest(
        Boolean isConsentGiven,
        String countryCode,
        String ageGroup,
        String gender,
        List<String> interests,
        List<String> conditions) {
}
