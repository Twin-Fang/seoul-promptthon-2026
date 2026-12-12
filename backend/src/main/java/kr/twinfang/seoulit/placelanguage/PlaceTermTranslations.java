package kr.twinfang.seoulit.placelanguage;

import java.util.List;
import java.util.Map;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import kr.twinfang.seoulit.visitseoul.VisitSeoulLanguages;

/**
 * 정해진 낱말 번역표 (AI 대신): 지하철 호선 이름, 접근성 고정 문구
 * 표에 없는 값은 그대로 돌려줌 (남은 한글은 AI 번역 대상)
 */
public final class PlaceTermTranslations {

    private static final Pattern NUMBERED_LINE_PATTERN = Pattern.compile("^([1-9])호선$");
    // 언어 > "N호선" 형식 ({n}은 번호)
    private static final Map<String, String> NUMBERED_LINE_FORMAT_BY_LANGUAGE = Map.of(
            "en", "Line {n}", "ja", "{n}号線", "zh-CN", "{n}号线", "zh-TW", "{n}號線",
            "ru", "Линия {n}", "es", "Línea {n}", "fr", "Ligne {n}", "de", "Linie {n}");
    // 이름 있는 노선 > 로마자 표기 (고유 이름이라 모든 외국어 화면에서 같음)
    private static final Map<String, String> ROMANIZED_LINE_NAME_BY_KOREAN = Map.ofEntries(
            Map.entry("경의중앙선", "Gyeongui-Jungang Line"), Map.entry("공항철도", "AREX"),
            Map.entry("분당선", "Bundang Line"), Map.entry("신분당선", "Shinbundang Line"),
            Map.entry("수인분당선", "Suin-Bundang Line"), Map.entry("경춘선", "Gyeongchun Line"),
            Map.entry("우이신설선", "Ui-Sinseol Line"), Map.entry("신림선", "Sillim Line"),
            Map.entry("서해선", "Seohae Line"), Map.entry("김포골드라인", "Gimpo Goldline"),
            Map.entry("경강선", "Gyeonggang Line"), Map.entry("의정부경전철", "Uijeongbu LRT"));
    // 번역표 언어 순서 (한국어 제외 8개)
    private static final List<String> TABLE_LANGUAGES = List.of("en", "ja", "zh-CN", "zh-TW", "ru", "es", "fr", "de");
    // 한국어 문구 > 언어 순서대로 번역
    private static final Map<String, List<String>> PHRASE_TRANSLATIONS = Map.ofEntries(
            phrase("엘리베이터 있음", "Elevator available", "エレベーターあり", "有电梯", "有電梯",
                    "Есть лифт", "Hay ascensor", "Ascenseur disponible", "Aufzug vorhanden"),
            phrase("엘리베이터 없음", "No elevator", "エレベーターなし", "无电梯", "無電梯",
                    "Лифта нет", "No hay ascensor", "Pas d'ascenseur", "Kein Aufzug"),
            phrase("장애인 화장실 있음", "Accessible restroom available", "バリアフリートイレあり", "有无障碍卫生间", "有無障礙廁所",
                    "Есть туалет для людей с инвалидностью", "Hay baño accesible",
                    "Toilettes accessibles disponibles", "Barrierefreie Toilette vorhanden"),
            phrase("장애인 주차장 있음", "Accessible parking available", "障がい者用駐車場あり", "有无障碍停车位", "有無障礙停車位",
                    "Есть парковка для людей с инвалидностью", "Hay aparcamiento accesible",
                    "Parking accessible disponible", "Behindertenparkplatz vorhanden"),
            phrase("출입구까지 경사로가 설치되어 있음", "Ramp installed up to the entrance", "出入口までスロープあり",
                    "出入口设有坡道", "出入口設有坡道", "К входу ведёт пандус", "Hay rampa hasta la entrada",
                    "Rampe jusqu'à l'entrée", "Rampe bis zum Eingang vorhanden"),
            phrase("대여가능", "Available for rent", "貸出可", "可租借", "可租借",
                    "Можно взять напрокат", "Disponible en alquiler", "Location possible", "Verleih möglich"),
            phrase("있음", "Available", "あり", "有", "有", "Есть", "Disponible", "Disponible", "Vorhanden"),
            phrase("없음", "Not available", "なし", "无", "無", "Нет", "No disponible", "Non disponible", "Nicht vorhanden"));

    private PlaceTermTranslations() {
    }

    /**
     * 노선 이름 > 화면 언어 이름 (예: "1호선" > "1号線", 모르는 이름은 그대로)
     */
    public static String toLineName(String koreanLineName, String language) {
        if (koreanLineName == null || VisitSeoulLanguages.KOREAN.equals(language)) {
            return koreanLineName;
        }
        String trimmedName = koreanLineName.strip();
        Matcher numberedLineMatcher = NUMBERED_LINE_PATTERN.matcher(trimmedName);
        if (numberedLineMatcher.matches()) {
            String format = NUMBERED_LINE_FORMAT_BY_LANGUAGE.getOrDefault(language, NUMBERED_LINE_FORMAT_BY_LANGUAGE.get("en"));
            return format.replace("{n}", numberedLineMatcher.group(1));
        }
        return ROMANIZED_LINE_NAME_BY_KOREAN.getOrDefault(trimmedName, koreanLineName);
    }

    /**
     * 접근성 문구 > 화면 언어 문구 (표에 있는 고정 문구만, 없으면 그대로)
     */
    public static String toAccessibilityPhrase(String koreanText, String language) {
        if (koreanText == null || VisitSeoulLanguages.KOREAN.equals(language)) {
            return koreanText;
        }
        List<String> translations = PHRASE_TRANSLATIONS.get(koreanText.strip());
        int languageIndex = TABLE_LANGUAGES.indexOf(language);
        if (translations == null) {
            return koreanText;
        }
        return translations.get(languageIndex < 0 ? 0 : languageIndex);
    }

    private static Map.Entry<String, List<String>> phrase(String korean, String... translations) {
        return Map.entry(korean, List.of(translations));
    }
}
