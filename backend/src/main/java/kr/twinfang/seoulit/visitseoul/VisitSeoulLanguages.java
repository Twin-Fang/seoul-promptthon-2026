package kr.twinfang.seoulit.visitseoul;

import java.util.List;

/**
 * 재단 데이터 언어판 9개와 누락 계산
 */
public final class VisitSeoulLanguages {

    public static final String KOREAN = "ko";
    public static final String ENGLISH = "en";
    // 전체 언어판 (표시 순서 고정)
    public static final List<String> ALL_LANGUAGES = List.of("ko", "en", "ja", "zh-CN", "zh-TW", "ru", "es", "fr", "de");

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
}
