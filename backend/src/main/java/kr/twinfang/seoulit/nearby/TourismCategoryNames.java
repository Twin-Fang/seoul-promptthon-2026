package kr.twinfang.seoulit.nearby;

import java.util.Map;
import java.util.regex.Pattern;
import kr.twinfang.seoulit.visitseoul.VisitSeoulLanguages;

/**
 * 한국관광공사 대분류 코드(lclsSystm1) > 화면 표시 이름 (분류 표시의 단일 변환 지점)
 * 모르는 영문 코드는 숨김(null), 이미 이름인 값은 그대로
 */
final class TourismCategoryNames {

    // 영문 대문자 2~3자는 분류 코드로 간주
    private static final Pattern CODE_PATTERN = Pattern.compile("^[A-Z]{2,3}$");
    private static final Pattern HANGUL_PATTERN = Pattern.compile("[가-힣]");
    // "축제-문화/예술" > "축제" 구분자
    private static final String SUBCATEGORY_DELIMITER = "-";
    // 코드 > 한국어 이름
    private static final Map<String, String> KOREAN_NAME_BY_CODE = Map.of(
            "AC", "숙박", "EV", "축제·공연·행사", "EX", "체험관광", "FD", "음식", "HS", "역사관광",
            "LS", "레포츠", "NA", "자연관광", "SH", "쇼핑", "VE", "문화관광");
    // 코드 > 영어 이름
    private static final Map<String, String> ENGLISH_NAME_BY_CODE = Map.of(
            "AC", "Accommodation", "EV", "Festival & Event", "EX", "Experience", "FD", "Food", "HS", "Historic",
            "LS", "Leisure", "NA", "Nature", "SH", "Shopping", "VE", "Culture");

    private TourismCategoryNames() {
    }

    /** 분류 원본 > 표시 이름 (코드는 언어별 이름, 모르는 코드·영어 화면의 한글 이름은 null) */
    static String toDisplayName(String subcategory, String language) {
        if (subcategory == null || subcategory.isBlank()) {
            return null;
        }
        String trimmed = subcategory.trim();
        boolean isKorean = VisitSeoulLanguages.KOREAN.equals(language);
        if (CODE_PATTERN.matcher(trimmed).matches()) {
            return (isKorean ? KOREAN_NAME_BY_CODE : ENGLISH_NAME_BY_CODE).get(trimmed);
        }
        // 한글 이름은 영어 화면에서 숨김
        if (!isKorean && HANGUL_PATTERN.matcher(trimmed).find()) {
            return null;
        }
        return trimmed;
    }
}
