package kr.twinfang.seoulit.matching;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.regex.Pattern;
import kr.twinfang.seoulit.extraction.ExtractedPlace;
import kr.twinfang.seoulit.extraction.PlaceCategory;
import kr.twinfang.seoulit.visitseoul.VisitSeoulLanguages;
import org.springframework.stereotype.Component;

/**
 * S3 검색 순서 계획: ① 한국어 이름 ② 영어 이름 ③ 이름 없이 지역 힌트 ④ 다른 분류, 최대 4회
 * 키워드는 검색 언어와 같은 언어로 넣어야 결과가 나옴
 */
@Component
public class SearchAttemptPlanner {

    public static final int MAXIMUM_ATTEMPT_COUNT = 4;
    private static final Pattern HANGUL_PATTERN = Pattern.compile("[\\uAC00-\\uD7A3]");
    private static final Pattern LATIN_LETTER_PATTERN = Pattern.compile("[A-Za-z]");
    // ④에서 바꿔 볼 분류: 식당·시장·행사는 명소로도 등록돼 있는 경우가 많음
    private static final Map<PlaceCategory, PlaceCategory> FALLBACK_CATEGORY_BY_CATEGORY = Map.of(
            PlaceCategory.RESTAURANT, PlaceCategory.SHOPPING,
            PlaceCategory.SHOPPING, PlaceCategory.ATTRACTION,
            PlaceCategory.ATTRACTION, PlaceCategory.SHOPPING,
            PlaceCategory.FESTIVAL, PlaceCategory.ATTRACTION,
            PlaceCategory.ACCOMMODATION, PlaceCategory.ATTRACTION);

    /**
     * 장소 1건의 검색 시도 목록 (값이 없는 단계는 건너뜀)
     */
    public List<SearchAttempt> planAttempts(ExtractedPlace extractedPlace) {
        String categoryGroup = extractedPlace.category().toCategoryGroup();
        String koreanKeyword = findKoreanKeyword(extractedPlace);
        String englishKeyword = findEnglishKeyword(extractedPlace);
        List<SearchAttempt> searchAttempts = new ArrayList<>();
        if (koreanKeyword != null) {
            searchAttempts.add(new SearchAttempt(categoryGroup, koreanKeyword, null, VisitSeoulLanguages.KOREAN));
        }
        if (englishKeyword != null) {
            searchAttempts.add(new SearchAttempt(categoryGroup, englishKeyword, null, VisitSeoulLanguages.ENGLISH));
        }
        if (hasText(extractedPlace.areaHint())) {
            searchAttempts.add(new SearchAttempt(
                    categoryGroup, null, extractedPlace.areaHint(), VisitSeoulLanguages.ENGLISH));
        }
        String fallbackCategoryGroup =
                FALLBACK_CATEGORY_BY_CATEGORY.get(extractedPlace.category()).toCategoryGroup();
        if (koreanKeyword != null) {
            searchAttempts.add(
                    new SearchAttempt(fallbackCategoryGroup, koreanKeyword, null, VisitSeoulLanguages.KOREAN));
        } else if (englishKeyword != null) {
            searchAttempts.add(
                    new SearchAttempt(fallbackCategoryGroup, englishKeyword, null, VisitSeoulLanguages.ENGLISH));
        }
        return searchAttempts.stream().limit(MAXIMUM_ATTEMPT_COUNT).toList();
    }

    // 한국어 이름, 없으면 원문이 한글일 때 원문
    private String findKoreanKeyword(ExtractedPlace extractedPlace) {
        if (hasText(extractedPlace.nameKo())) {
            return extractedPlace.nameKo();
        }
        return HANGUL_PATTERN.matcher(extractedPlace.nameOriginal()).find() ? extractedPlace.nameOriginal() : null;
    }

    // 영어 이름, 없으면 원문이 로마자일 때 원문
    private String findEnglishKeyword(ExtractedPlace extractedPlace) {
        if (hasText(extractedPlace.nameEn())) {
            return extractedPlace.nameEn();
        }
        String nameOriginal = extractedPlace.nameOriginal();
        boolean isLatinName = LATIN_LETTER_PATTERN.matcher(nameOriginal).find()
                && !HANGUL_PATTERN.matcher(nameOriginal).find();
        return isLatinName ? nameOriginal : null;
    }

    private boolean hasText(String text) {
        return text != null && !text.isBlank();
    }
}
