package kr.twinfang.seoulit.nearby;

import java.util.List;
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
    // 코드 > 화면 언어 9개 이름 (VisitSeoulLanguages.ALL_LANGUAGES 순서: ko, en, ja, zh-CN, zh-TW, ru, es, fr, de)
    private static final Map<String, List<String>> NAMES_BY_CODE = Map.of(
            "AC", List.of("숙박", "Accommodation", "宿泊", "住宿", "住宿", "Проживание", "Alojamiento", "Hébergement", "Unterkunft"),
            "EV", List.of("축제·공연·행사", "Festival & Event", "祭り・イベント", "节庆·活动", "節慶·活動", "Фестивали и события",
                    "Festivales y eventos", "Festivals et événements", "Feste & Veranstaltungen"),
            "EX", List.of("체험관광", "Experience", "体験", "体验", "體驗", "Активный отдых", "Experiencias", "Expériences", "Erlebnisse"),
            "FD", List.of("음식", "Food", "グルメ", "美食", "美食", "Еда", "Gastronomía", "Gastronomie", "Essen"),
            "HS", List.of("역사관광", "Historic", "歴史", "历史", "歷史", "История", "Historia", "Histoire", "Geschichte"),
            "LS", List.of("레포츠", "Leisure", "レジャー", "休闲运动", "休閒運動", "Досуг", "Ocio", "Loisirs", "Freizeit"),
            "NA", List.of("자연관광", "Nature", "自然", "自然", "自然", "Природа", "Naturaleza", "Nature", "Natur"),
            "SH", List.of("쇼핑", "Shopping", "ショッピング", "购物", "購物", "Шопинг", "Compras", "Shopping", "Shopping"),
            "VE", List.of("문화관광", "Culture", "文化", "文化", "文化", "Культура", "Cultura", "Culture", "Kultur"));

    private TourismCategoryNames() {
    }

    /** 분류 원본 > 표시 이름 (코드는 9개 언어 이름, 모르는 코드·한국어 화면이 아닐 때의 한글 이름은 null) */
    static String toDisplayName(String subcategory, String language) {
        if (subcategory == null || subcategory.isBlank()) {
            return null;
        }
        String trimmed = subcategory.trim();
        boolean isKorean = VisitSeoulLanguages.KOREAN.equals(language);
        if (CODE_PATTERN.matcher(trimmed).matches()) {
            List<String> names = NAMES_BY_CODE.get(trimmed);
            int languageIndex = VisitSeoulLanguages.ALL_LANGUAGES.indexOf(language);
            return names == null ? null : names.get(languageIndex < 0 ? 1 : languageIndex);
        }
        // 한글 이름은 영어 화면에서 숨김
        if (!isKorean && HANGUL_PATTERN.matcher(trimmed).find()) {
            return null;
        }
        return trimmed;
    }
}
