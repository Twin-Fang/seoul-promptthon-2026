package kr.twinfang.seoulit.nearby;

import com.fasterxml.jackson.databind.JsonNode;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import kr.twinfang.seoulit.officialinfo.OfficialInfoResponse;
import kr.twinfang.seoulit.officialinfo.OfficialInfoService;
import kr.twinfang.seoulit.placelanguage.NameWithOriginal;
import kr.twinfang.seoulit.placelanguage.PlaceTextTranslator;
import kr.twinfang.seoulit.placelanguage.ScreenLanguageText;
import kr.twinfang.seoulit.visitseoul.VisitSeoulLanguages;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;

/**
 * 장소 상세를 화면 언어로 맞춤: 값마다 재단의 화면 언어 글 > 데이터 서버의 화면 언어 글 > 번역(저장된 번역 포함) > 원문
 * 좌표·영업 상태·사진·지하철 거리처럼 구조화된 값은 그대로, 어느 언어에도 글이 없는 칸은 null 유지
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class NearbyDetailLocalizer {

    // 재단 정보를 붙일 수 있는 장소 ID (관광공사 장소만, 행사·프로그램은 재단 정보와 짝이 맞지 않음)
    private static final String OFFICIAL_INFO_PLACE_ID_PREFIX = "tour-";
    private static final String TITLE_SLOT = "title";
    private static final String SUMMARY_SLOT = "summary";
    private static final String HOURS_SLOT = "openingHours";
    private static final String CLOSED_DAYS_SLOT = "closedDays";
    private static final String PRICE_SLOT = "priceText";
    private static final String ADDRESS_SLOT = "address";
    private static final String VENUE_SLOT = "venue";
    private static final String AUDIENCE_SLOT = "audience";
    private static final String RESERVATION_SLOT = "reservationStatus";
    private static final String ACCESSIBILITY_SLOT_PREFIX = "accessibility.";
    private static final List<String> ACCESSIBILITY_KEYS =
            List.of("wheelchair", "elevator", "restroom", "parking", "route", "stroller", "lactationRoom");

    private final OfficialInfoService officialInfoService;
    private final PlaceTextTranslator placeTextTranslator;

    /**
     * 기본 상세(데이터 서버 값) > 화면 언어로 맞춘 상세
     */
    NearbyDetailResponse localize(String placeId, String language, JsonNode place, NearbyDetailResponse detail) {
        if (detail.place() == null) {
            return detail;
        }
        String dataLanguage = place.path("language").asText(null);
        OfficialInfoResponse.Info officialInfo = findScreenLanguageOfficialInfo(placeId, language);
        // 칸 이름 > 최종 글, 번역이 필요한 칸 이름 > 원문
        Map<String, String> resolvedTextBySlot = new LinkedHashMap<>();
        Map<String, String> sourceTextBySlot = new LinkedHashMap<>();
        for (Map.Entry<String, String> slot : readDataServerTexts(place, detail, language).entrySet()) {
            String officialText = officialInfo == null ? null : readOfficialText(officialInfo, slot.getKey());
            if (isPresent(officialText)) {
                resolvedTextBySlot.put(slot.getKey(), officialText);
            } else if (ScreenLanguageText.needsTranslation(slot.getValue(), language, dataLanguage)) {
                sourceTextBySlot.put(slot.getKey(), slot.getValue());
            } else if (isPresent(slot.getValue())) {
                resolvedTextBySlot.put(slot.getKey(), slot.getValue());
            }
        }
        Map<String, String> translatedTextBySlot = placeTextTranslator.translate(placeId, language, sourceTextBySlot);
        sourceTextBySlot.forEach((slotName, sourceText) -> resolvedTextBySlot.put(
                slotName, translatedTextBySlot.containsKey(slotName)
                        ? formatTranslatedText(slotName, translatedTextBySlot.get(slotName), sourceText, language)
                        : sourceText));
        boolean isTranslated = !translatedTextBySlot.isEmpty() || (officialInfo != null && officialInfo.isTranslated());
        String phone = officialInfo != null && isPresent(officialInfo.phone()) ? officialInfo.phone() : detail.phone();
        return buildDetail(detail, resolvedTextBySlot, phone, isTranslated);
    }

    // 재단 정보 중 화면 언어판 (조회 실패·화면 언어가 아닌 언어판·한국어 화면·행사 장소는 null)
    private OfficialInfoResponse.Info findScreenLanguageOfficialInfo(String placeId, String language) {
        if (VisitSeoulLanguages.KOREAN.equals(language) || !placeId.startsWith(OFFICIAL_INFO_PLACE_ID_PREFIX)) {
            return null;
        }
        try {
            OfficialInfoResponse response = officialInfoService.findOfficialInfo(placeId, language);
            boolean isScreenLanguage = response.info() != null && language.equals(response.info().language());
            return "ok".equals(response.status()) && isScreenLanguage ? response.info() : null;
        } catch (RuntimeException failure) {
            log.warn("[place language] official info skipped : {}", failure.getClass().getSimpleName());
            return null;
        }
    }

    // 칸 이름 > 데이터 서버 글 (값이 없는 칸은 빠짐)
    private static Map<String, String> readDataServerTexts(JsonNode place, NearbyDetailResponse detail, String language) {
        Map<String, String> textBySlot = new LinkedHashMap<>();
        putIfPresent(textBySlot, TITLE_SLOT, findScreenLanguageTitle(place, language, detail.place().title()));
        putIfPresent(textBySlot, SUMMARY_SLOT, detail.summary());
        putIfPresent(textBySlot, HOURS_SLOT, detail.place().openingHours());
        putIfPresent(textBySlot, CLOSED_DAYS_SLOT, detail.closedDays());
        putIfPresent(textBySlot, PRICE_SLOT, detail.place().priceText());
        putIfPresent(textBySlot, ADDRESS_SLOT, detail.place().address());
        putIfPresent(textBySlot, VENUE_SLOT, detail.place().venue());
        putIfPresent(textBySlot, AUDIENCE_SLOT, detail.audience());
        putIfPresent(textBySlot, RESERVATION_SLOT, detail.reservationStatus());
        for (String key : ACCESSIBILITY_KEYS) {
            putIfPresent(textBySlot, ACCESSIBILITY_SLOT_PREFIX + key, readAccessibilityText(detail.accessibility(), key));
        }
        return textBySlot;
    }

    // 데이터 서버 titles 목록에 화면 언어 이름(한글 없는 것)이 있으면 그것, 없으면 기본 이름
    private static String findScreenLanguageTitle(JsonNode place, String language, String defaultTitle) {
        for (JsonNode titleEntry : place.path("titles")) {
            String title = titleEntry.path("title").asText("");
            if (language.equals(titleEntry.path("language").asText()) && !title.isBlank()
                    && (VisitSeoulLanguages.KOREAN.equals(language) || !ScreenLanguageText.containsHangul(title))) {
                return title;
            }
        }
        return defaultTitle;
    }

    // 재단 정보 > 칸 글 (소개는 긴 설명 우선)
    private static String readOfficialText(OfficialInfoResponse.Info officialInfo, String slotName) {
        return switch (slotName) {
            case TITLE_SLOT -> officialInfo.title();
            case SUMMARY_SLOT -> isPresent(officialInfo.description()) ? officialInfo.description() : officialInfo.summary();
            case HOURS_SLOT -> officialInfo.hours();
            case CLOSED_DAYS_SLOT -> officialInfo.closedDays();
            case PRICE_SLOT -> officialInfo.usageFee();
            case ADDRESS_SLOT -> officialInfo.address();
            default -> null;
        };
    }

    // 번역한 이름은 "번역 (한국어 원래 이름)"
    private static String formatTranslatedText(String slotName, String translatedText, String sourceText, String language) {
        return TITLE_SLOT.equals(slotName) ? NameWithOriginal.format(translatedText, sourceText, language) : translatedText;
    }

    private static NearbyDetailResponse buildDetail(
            NearbyDetailResponse detail, Map<String, String> textBySlot, String phone, boolean isTranslated) {
        NearbyDetailResponse.BasicPlace basicPlace = detail.place();
        NearbyDetailResponse.BasicPlace localizedPlace = new NearbyDetailResponse.BasicPlace(
                textBySlot.getOrDefault(TITLE_SLOT, basicPlace.title()), basicPlace.imageUrl(),
                textBySlot.get(ADDRESS_SLOT), textBySlot.get(VENUE_SLOT), basicPlace.categoryCode(),
                basicPlace.categoryName(), basicPlace.isFree(), basicPlace.source(), basicPlace.homepage(),
                basicPlace.startsOn(), basicPlace.endsOn(), textBySlot.get(PRICE_SLOT), textBySlot.get(HOURS_SLOT),
                basicPlace.latitude(), basicPlace.longitude(), basicPlace.openStatus());
        List<String> accessibilityTexts = new ArrayList<>();
        ACCESSIBILITY_KEYS.forEach(key -> accessibilityTexts.add(textBySlot.get(ACCESSIBILITY_SLOT_PREFIX + key)));
        NearbyDetailResponse.Accessibility accessibility = detail.accessibility() == null ? null
                : new NearbyDetailResponse.Accessibility(
                        accessibilityTexts.get(0), accessibilityTexts.get(1), accessibilityTexts.get(2),
                        accessibilityTexts.get(3), accessibilityTexts.get(4), accessibilityTexts.get(5),
                        accessibilityTexts.get(6));
        return new NearbyDetailResponse(
                textBySlot.get(SUMMARY_SLOT), textBySlot.get(CLOSED_DAYS_SLOT), phone, textBySlot.get(AUDIENCE_SLOT),
                textBySlot.get(RESERVATION_SLOT), detail.subway(), accessibility, detail.raw(), localizedPlace,
                isTranslated);
    }

    private static String readAccessibilityText(NearbyDetailResponse.Accessibility accessibility, String key) {
        if (accessibility == null) {
            return null;
        }
        return switch (key) {
            case "wheelchair" -> accessibility.wheelchair();
            case "elevator" -> accessibility.elevator();
            case "restroom" -> accessibility.restroom();
            case "parking" -> accessibility.parking();
            case "route" -> accessibility.route();
            case "stroller" -> accessibility.stroller();
            default -> accessibility.lactationRoom();
        };
    }

    private static void putIfPresent(Map<String, String> textBySlot, String slotName, String text) {
        if (isPresent(text)) {
            textBySlot.put(slotName, text);
        }
    }

    private static boolean isPresent(String text) {
        return text != null && !text.isBlank();
    }
}
