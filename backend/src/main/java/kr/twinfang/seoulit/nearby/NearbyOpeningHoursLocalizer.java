package kr.twinfang.seoulit.nearby;

import java.util.List;
import java.util.Map;
import kr.twinfang.seoulit.placelanguage.OpeningHoursTermTranslations;
import kr.twinfang.seoulit.placelanguage.PlaceTextTranslator;
import kr.twinfang.seoulit.placelanguage.ScreenLanguageText;
import kr.twinfang.seoulit.visitseoul.VisitSeoulLanguages;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;

/**
 * 주변 목록의 운영시간을 화면 언어로: 낱말 표(평일, 주말, 요일 등) > 남은 한글은 저장된 번역
 * 저장된 번역이 없으면 이번 응답은 원문, 뒤에서 번역해 다음 요청부터 사용 (응답을 늦추지 않음, 응답당 뒤 번역 10곳까지)
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class NearbyOpeningHoursLocalizer {

    // 장소 페이지와 같은 칸 이름 (같은 번역기·저장소)
    private static final String HOURS_SLOT = "openingHours";
    // 한 응답에서 뒤 번역을 시작하는 최대 장소 수
    private static final int MAXIMUM_BACKGROUND_PLACE_COUNT = 10;

    private final PlaceTextTranslator placeTextTranslator;

    /**
     * 목록 응답 > 운영시간을 화면 언어로 바꾼 응답 (한국어 화면·한글 없는 값은 그대로)
     */
    NearbyResponse localize(NearbyResponse response, String language) {
        if (VisitSeoulLanguages.KOREAN.equals(language)) {
            return response;
        }
        int[] remainingBackgroundCount = {MAXIMUM_BACKGROUND_PLACE_COUNT};
        return new NearbyResponse(
                response.facilities().stream().map(facility -> localizeFacility(facility, language)).toList(),
                localizePlaces(response.restaurants(), language, remainingBackgroundCount),
                localizePlaces(response.events(), language, remainingBackgroundCount),
                localizePlaces(response.attractions(), language, remainingBackgroundCount),
                localizePlaces(response.programs(), language, remainingBackgroundCount));
    }

    private static NearbyResponse.NearbyFacility localizeFacility(NearbyResponse.NearbyFacility facility, String language) {
        String localizedHours = OpeningHoursTermTranslations.translate(facility.openingHours(), language);
        return localizedHours == null || localizedHours.equals(facility.openingHours()) ? facility
                : new NearbyResponse.NearbyFacility(
                        facility.type(), facility.name(), facility.displayName(), facility.walkMinutes(),
                        facility.distanceMeters(), facility.address(), facility.phone(), localizedHours,
                        facility.attributes(), facility.raw());
    }

    private List<NearbyResponse.NearbyPlace> localizePlaces(
            List<NearbyResponse.NearbyPlace> places, String language, int[] remainingBackgroundCount) {
        return places.stream().map(place -> localizePlace(place, language, remainingBackgroundCount)).toList();
    }

    private NearbyResponse.NearbyPlace localizePlace(
            NearbyResponse.NearbyPlace place, String language, int[] remainingBackgroundCount) {
        if (!ScreenLanguageText.containsHangul(place.openingHours())) {
            return place;
        }
        String termTranslatedHours = OpeningHoursTermTranslations.translate(place.openingHours(), language);
        String localizedHours = OpeningHoursTermTranslations.isFullyTranslated(termTranslatedHours)
                ? termTranslatedHours
                : findStoredHours(place, language, remainingBackgroundCount);
        return localizedHours == null ? place : new NearbyResponse.NearbyPlace(
                place.id(), place.title(), place.address(), place.venue(), place.walkMinutes(), place.imageUrl(),
                place.subcategory(), place.isFree(), place.source(), place.homepage(), place.startsOn(),
                place.endsOn(), place.priceText(), localizedHours, place.summary(), place.raw());
    }

    // 저장된 번역 (없으면 null, 상한 안에서 뒤에서 번역 시작)
    private String findStoredHours(NearbyResponse.NearbyPlace place, String language, int[] remainingBackgroundCount) {
        if (place.id() == null || remainingBackgroundCount[0] <= 0) {
            return null;
        }
        try {
            Map<String, String> storedTextBySlot = placeTextTranslator.findStoredOrTranslateInBackground(
                    place.id(), language, Map.of(HOURS_SLOT, place.openingHours()));
            if (!storedTextBySlot.containsKey(HOURS_SLOT)) {
                remainingBackgroundCount[0]--;
            }
            return storedTextBySlot.get(HOURS_SLOT);
        } catch (RuntimeException failure) {
            // 운영시간 번역 실패가 목록 응답을 막지 않음
            log.warn("[nearby hours] localize skipped : {}", failure.getClass().getSimpleName());
            return null;
        }
    }
}
