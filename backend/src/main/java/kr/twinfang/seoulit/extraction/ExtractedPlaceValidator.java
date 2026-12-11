package kr.twinfang.seoulit.extraction;

import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import kr.twinfang.seoulit.common.OutputTextCleaner;
import org.springframework.stereotype.Component;

/**
 * S2 출력 검증: URL·HTML 제거(OutputTextCleaner), 길이 제한(이름 60자, 근거 80자·단어 경계), 빈 이름·중복·애매한 후보(AmbiguousPlaceRule) 제외, 최대 8곳
 */
@Component
public class ExtractedPlaceValidator {

    public static final int MAXIMUM_PLACE_COUNT = 8;
    public static final int MAXIMUM_NAME_LENGTH = 60;
    public static final int MAXIMUM_EVIDENCE_LENGTH = 80;
    private static final Set<String> KNOWN_CONTENT_LANGUAGES = Set.of("en", "ja", "zh", "ko");
    private static final String OTHER_CONTENT_LANGUAGE = "other";

    /**
     * 장소 목록 정리 (구조가 비었으면 빈 목록)
     */
    public List<ExtractedPlace> validatePlaces(ExtractedPlaceList extractedPlaceList) {
        if (extractedPlaceList == null || extractedPlaceList.places() == null) {
            return List.of();
        }
        List<ExtractedPlace> validPlaces = new ArrayList<>();
        Set<String> seenNames = new HashSet<>();
        for (ExtractedPlace extractedPlace : extractedPlaceList.places()) {
            if (validPlaces.size() >= MAXIMUM_PLACE_COUNT) {
                break;
            }
            ExtractedPlace cleanedPlace = cleanPlace(extractedPlace);
            if (cleanedPlace != null && !isAmbiguous(cleanedPlace)
                    && seenNames.add(cleanedPlace.nameOriginal().toLowerCase())) {
                validPlaces.add(cleanedPlace);
            }
        }
        return validPlaces;
    }

    /**
     * 언어 코드 정리: en, ja, zh, ko 외에는 other
     */
    public String normalizeContentLanguage(String contentLanguage) {
        if (contentLanguage == null) {
            return OTHER_CONTENT_LANGUAGE;
        }
        String lowerCaseLanguage = contentLanguage.strip().toLowerCase();
        String primaryLanguage = lowerCaseLanguage.length() > 2 ? lowerCaseLanguage.substring(0, 2) : lowerCaseLanguage;
        return KNOWN_CONTENT_LANGUAGES.contains(primaryLanguage) ? primaryLanguage : OTHER_CONTENT_LANGUAGE;
    }

    private boolean isAmbiguous(ExtractedPlace place) {
        return AmbiguousPlaceRule.isLowConfidence(place) || AmbiguousPlaceRule.isAreaNameOnly(place);
    }

    // 필수값 3개(이름, 분류, 근거)가 없으면 null
    private ExtractedPlace cleanPlace(ExtractedPlace extractedPlace) {
        if (extractedPlace == null || extractedPlace.category() == null) {
            return null;
        }
        String nameOriginal = OutputTextCleaner.clean(extractedPlace.nameOriginal(), MAXIMUM_NAME_LENGTH);
        String evidence = OutputTextCleaner.cleanAtWordBoundary(extractedPlace.evidence(), MAXIMUM_EVIDENCE_LENGTH);
        if (nameOriginal.isEmpty() || evidence.isEmpty()) {
            return null;
        }
        ExtractionConfidence confidence =
                extractedPlace.confidence() == null ? ExtractionConfidence.LOW : extractedPlace.confidence();
        return new ExtractedPlace(
                nameOriginal,
                OutputTextCleaner.clean(extractedPlace.nameKo(), MAXIMUM_NAME_LENGTH),
                OutputTextCleaner.clean(extractedPlace.nameEn(), MAXIMUM_NAME_LENGTH),
                extractedPlace.category(),
                OutputTextCleaner.clean(extractedPlace.areaHint(), MAXIMUM_NAME_LENGTH),
                evidence,
                confidence,
                extractedPlace.evidenceSource(),
                OutputTextCleaner.clean(extractedPlace.areaHintKo(), MAXIMUM_NAME_LENGTH));
    }
}
