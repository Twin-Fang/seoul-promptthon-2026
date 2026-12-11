package kr.twinfang.seoulit.visitseoul;

import java.util.List;
import java.util.Map;
import java.util.Optional;

/**
 * 재단 데이터 언어판 9개 (화면 언어와 같은 9개)와 누락 계산, 화면 언어 정리, AI 문구 언어 이름
 */
public final class VisitSeoulLanguages {

    public static final String KOREAN = "ko";
    public static final String ENGLISH = "en";
    // 전체 언어판 (표시 순서 고정)
    public static final List<String> ALL_LANGUAGES = List.of("ko", "en", "ja", "zh-CN", "zh-TW", "ru", "es", "fr", "de");

    // AI 문구 지시에 쓰는 언어 이름
    private static final Map<String, String> ENGLISH_NAME_BY_LANGUAGE = Map.of(
            "ko", "Korean", "en", "English", "ja", "Japanese", "zh-CN", "Simplified Chinese",
            "zh-TW", "Traditional Chinese", "ru", "Russian", "es", "Spanish", "fr", "French", "de", "German");

    // 공식 정보 조회(get_official_info)가 지원하는 언어 (es, fr, de는 없음)
    private static final List<String> OFFICIAL_INFO_LANGUAGES = List.of("ko", "en", "ja", "zh-CN", "zh-TW", "ru");

    private VisitSeoulLanguages() {
    }

    /**
     * 있는 언어 목록 > 없는 언어 목록 (전체 9개 기준)
     */
    public static List<String> findMissingLanguages(List<String> availableLanguages) {
        return ALL_LANGUAGES.stream()
                .filter(language -> !availableLanguages.contains(language))
                .toList();
    }

    /**
     * 요청 언어 > 지원하는 화면 언어 코드 (대소문자 무시, 지원하지 않으면 빈 값)
     */
    public static Optional<String> findSupportedLanguage(String requestedLanguage) {
        if (requestedLanguage == null) {
            return Optional.empty();
        }
        String strippedLanguage = requestedLanguage.strip();
        return ALL_LANGUAGES.stream().filter(language -> language.equalsIgnoreCase(strippedLanguage)).findFirst();
    }

    /**
     * 요청 언어 > 데이터 서버에 보낼 언어 (지원하지 않으면 영어)
     */
    public static String toDataServerLanguage(String requestedLanguage) {
        return findSupportedLanguage(requestedLanguage).orElse(ENGLISH);
    }

    /**
     * 요청 언어 > 공식 정보 조회에 보낼 언어 (조회가 지원하지 않는 언어와 모르는 값은 영어)
     */
    public static String toOfficialInfoLanguage(String requestedLanguage) {
        String language = toDataServerLanguage(requestedLanguage);
        return OFFICIAL_INFO_LANGUAGES.contains(language) ? language : ENGLISH;
    }

    /**
     * 언어 코드 > AI 문구 지시에 쓰는 영어 언어 이름 (모르는 코드는 English)
     */
    public static String toEnglishName(String language) {
        return ENGLISH_NAME_BY_LANGUAGE.getOrDefault(language, ENGLISH_NAME_BY_LANGUAGE.get(ENGLISH));
    }
}
