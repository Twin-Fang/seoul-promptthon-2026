package kr.twinfang.seoulit.analysis;

import java.util.List;
import java.util.Map;
import kr.twinfang.seoulit.nearby.NearbyNameLocalizer;
import kr.twinfang.seoulit.placelanguage.ScreenLanguageText;
import kr.twinfang.seoulit.placelanguage.SubwayInfoStationNames;
import kr.twinfang.seoulit.visitseoul.VisitSeoulLanguages;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;

/**
 * 결과 카드를 화면 언어로: 공식 소개·운영시간(낱말 표 > 저장된 번역), 지하철 역·노선 이름, 한글이 남은 displayName(저장된 번역 > 번역, 최대 대기)
 * 번역하지 못한 글은 원문 유지, 저장된 분석 결과는 바꾸지 않고 응답 사본만 바꿈
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class AnalysisPlaceNameLocalizer {

    private final NearbyNameLocalizer nearbyNameLocalizer;
    private final AnalysisOfficialTextLocalizer analysisOfficialTextLocalizer;

    public AnalysisResponse localize(AnalysisResponse response) {
        return localizePlaceNames(localizeSubwayLineNames(localizeOfficialTexts(response)));
    }

    // 공식 장소의 소개·운영시간·휴무 등 글 > 화면 언어 (한국어 화면은 그대로)
    private AnalysisResponse localizeOfficialTexts(AnalysisResponse response) {
        String language = response.uiLanguageOrDefault();
        if (VisitSeoulLanguages.KOREAN.equals(language) || response.places() == null) {
            return response;
        }
        return response.withPlaces(response.places().stream()
                .map(placeCard -> placeCard.official() == null
                        ? placeCard
                        : placeCard.withOfficial(analysisOfficialTextLocalizer.localize(placeCard.official(), language)))
                .toList());
    }

    // 공식 지하철 안내의 역 이름·노선 이름 > 화면 언어 (저장된 결과·예전 결과 공통, 이미 바뀐 값은 그대로)
    private AnalysisResponse localizeSubwayLineNames(AnalysisResponse response) {
        String language = response.uiLanguageOrDefault();
        if (VisitSeoulLanguages.KOREAN.equals(language) || response.places() == null) {
            return response;
        }
        Map<String, String> translatedStationByKoreanName = findTranslatedStationNames(response, language);
        return response.withPlaces(response.places().stream()
                .map(placeCard -> placeCard.official() == null
                        ? placeCard
                        : placeCard.withOfficial(placeCard.official().withLocalizedSubwayInfo(
                                language, translatedStationByKoreanName)))
                .toList());
    }

    // 결과 전체의 한글 역 이름 > 번역한 역 이름 (응답을 늦추지 않으려고 저장된 번역만, 없는 역은 뒤에서 번역)
    private Map<String, String> findTranslatedStationNames(AnalysisResponse response, String language) {
        List<String> koreanStationNames = response.places().stream()
                .filter(placeCard -> placeCard.official() != null)
                .flatMap(placeCard -> SubwayInfoStationNames.findKoreanStationNames(placeCard.official().subwayInfo()).stream())
                .distinct()
                .toList();
        if (koreanStationNames.isEmpty()) {
            return Map.of();
        }
        try {
            return nearbyNameLocalizer.findStoredStationNamesOrQueue(koreanStationNames, language);
        } catch (RuntimeException failure) {
            // 역 이름 번역 실패가 결과 응답을 막지 않음
            log.warn("[station name] localize skipped : {}", failure.getClass().getSimpleName());
            return Map.of();
        }
    }

    private AnalysisResponse localizePlaceNames(AnalysisResponse response) {
        String language = response.uiLanguageOrDefault();
        if (VisitSeoulLanguages.KOREAN.equals(language) || response.places() == null) {
            return response;
        }
        List<String> koreanNames = response.places().stream()
                .map(AnalysisResponse.PlaceCard::displayName)
                .filter(ScreenLanguageText::containsHangul)
                .toList();
        if (koreanNames.isEmpty()) {
            return response;
        }
        Map<String, String> translatedNameByKoreanName;
        try {
            translatedNameByKoreanName = nearbyNameLocalizer.translateNamesPlain(koreanNames, language);
        } catch (RuntimeException failure) {
            // 이름 번역 실패가 결과 응답을 막지 않음
            log.warn("[place name] localize skipped : {}", failure.getClass().getSimpleName());
            return response;
        }
        if (translatedNameByKoreanName.isEmpty()) {
            return response;
        }
        return response.withPlaces(response.places().stream()
                .map(placeCard -> translatedNameByKoreanName.containsKey(placeCard.displayName())
                        ? placeCard.withDisplayName(translatedNameByKoreanName.get(placeCard.displayName()))
                        : placeCard)
                .toList());
    }
}
