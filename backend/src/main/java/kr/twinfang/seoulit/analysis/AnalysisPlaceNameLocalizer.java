package kr.twinfang.seoulit.analysis;

import java.util.List;
import java.util.Map;
import kr.twinfang.seoulit.nearby.NearbyNameLocalizer;
import kr.twinfang.seoulit.placelanguage.ScreenLanguageText;
import kr.twinfang.seoulit.visitseoul.VisitSeoulLanguages;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;

/**
 * 결과 카드의 장소 이름을 화면 언어로: 한글이 남은 displayName만 저장된 번역 > 번역(최대 대기) 순으로 교체
 * 번역하지 못한 이름은 원문 유지, 저장된 분석 결과는 바꾸지 않고 응답 사본만 바꿈
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class AnalysisPlaceNameLocalizer {

    private final NearbyNameLocalizer nearbyNameLocalizer;

    public AnalysisResponse localize(AnalysisResponse response) {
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
