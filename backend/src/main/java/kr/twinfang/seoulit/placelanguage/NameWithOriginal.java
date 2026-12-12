package kr.twinfang.seoulit.placelanguage;

import kr.twinfang.seoulit.visitseoul.VisitSeoulLanguages;

/**
 * 번역한 장소 이름 > "번역한 이름 (한국어 원래 이름)"
 */
public final class NameWithOriginal {

    private NameWithOriginal() {
    }

    public static String format(String translatedName, String koreanName, String screenLanguage) {
        boolean isKoreanScreen = VisitSeoulLanguages.KOREAN.equals(screenLanguage);
        boolean hasKoreanOriginal = ScreenLanguageText.containsHangul(koreanName);
        if (isKoreanScreen || !hasKoreanOriginal || translatedName.equalsIgnoreCase(koreanName)) {
            return translatedName;
        }
        return translatedName + " (" + koreanName.strip() + ")";
    }
}
