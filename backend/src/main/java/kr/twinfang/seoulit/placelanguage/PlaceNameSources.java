package kr.twinfang.seoulit.placelanguage;

import java.util.List;
import java.util.Map;
import kr.twinfang.seoulit.visitseoul.VisitSeoulLanguages;

/**
 * 장소 이름 하나를 고를 재료: 저장된 이름, 영상 속 이름, 공식 정보의 언어별 이름과 있는 언어판
 * 이름 선택 규칙 한 곳: 화면 언어 이름 > (번역한 이름) > 영어 이름 > 한국어 이름 (결과 카드·홈 추천 공통)
 */
public record PlaceNameSources(
        String displayName, String nameOriginal, Map<String, String> titleByLanguage, List<String> availableLanguages) {

    public PlaceNameSources {
        titleByLanguage = titleByLanguage == null ? Map.of() : titleByLanguage;
        availableLanguages = availableLanguages == null ? List.of() : availableLanguages;
    }

    /**
     * 번역 없이 정해지는 화면 언어 이름 (공식 정보의 화면 언어 이름 > 화면 언어판의 저장된 이름), 없으면 null
     */
    String findScreenLanguageName(String language) {
        String officialTitle = titleByLanguage.get(language);
        if (isNonKoreanName(officialTitle)) {
            return officialTitle;
        }
        boolean isDisplayNameFromScreenLanguageEdition = availableLanguages.contains(language);
        return isDisplayNameFromScreenLanguageEdition && isNonKoreanName(displayName) ? displayName : null;
    }

    /**
     * 번역의 원문이 될 한국어 이름 (공식 한국어 이름 > 저장된 이름 > 영상 속 이름), 없으면 null
     */
    public String findKoreanName() {
        for (String candidate : new String[] {titleByLanguage.get(VisitSeoulLanguages.KOREAN), displayName, nameOriginal}) {
            if (ScreenLanguageText.containsHangul(candidate)) {
                return candidate.strip();
            }
        }
        return null;
    }

    /**
     * 화면 언어 이름이 아직 없어 번역이 필요한 한국어 이름, 필요 없으면 null (한국어 화면은 항상 null)
     */
    public String findKoreanNameToTranslate(String language) {
        if (VisitSeoulLanguages.KOREAN.equals(language) || findScreenLanguageName(language) != null) {
            return null;
        }
        return findKoreanName();
    }

    /**
     * 표시 이름 하나: 화면 언어 이름 > 번역한 이름 > 영어 이름 > 한국어 이름 (한국어 화면은 저장된 이름 그대로)
     */
    public String pickDisplayName(String language, Map<String, String> translatedNameByKoreanName) {
        if (VisitSeoulLanguages.KOREAN.equals(language)) {
            return displayName;
        }
        String screenLanguageName = findScreenLanguageName(language);
        if (screenLanguageName != null) {
            return screenLanguageName;
        }
        String koreanName = findKoreanName();
        String translatedName = koreanName == null ? null : translatedNameByKoreanName.get(koreanName);
        if (isNonKoreanName(translatedName)) {
            return translatedName;
        }
        String englishTitle = titleByLanguage.get(VisitSeoulLanguages.ENGLISH);
        if (isNonKoreanName(englishTitle)) {
            return englishTitle;
        }
        // 영어 이름도 없으면 저장된 이름 (한국어 이름)
        return displayName;
    }

    // 비어 있지 않고 한글이 없는 이름
    private static boolean isNonKoreanName(String name) {
        return name != null && !name.isBlank() && !ScreenLanguageText.containsHangul(name);
    }
}
