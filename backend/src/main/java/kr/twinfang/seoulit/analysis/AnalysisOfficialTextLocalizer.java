package kr.twinfang.seoulit.analysis;

import java.util.LinkedHashMap;
import java.util.Map;
import kr.twinfang.seoulit.placelanguage.OpeningHoursTermTranslations;
import kr.twinfang.seoulit.placelanguage.PlaceTextTranslator;
import kr.twinfang.seoulit.placelanguage.ScreenLanguageText;
import kr.twinfang.seoulit.visitseoul.OfficialPlaceExtras;
import kr.twinfang.seoulit.visitseoul.OfficialPlaceView;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;

/**
 * 결과 카드의 공식 장소 글을 화면 언어로: 운영시간·휴무는 낱말 표 > 남은 한글은 저장된 번역(장소 페이지와 같은 번역기·저장소)
 * 저장된 번역이 없으면 이번 응답은 원문, 뒤에서 번역해 다음 요청부터 사용 (응답을 늦추지 않음)
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class AnalysisOfficialTextLocalizer {

    // 장소 페이지(NearbyDetailLocalizer)와 같은 칸 이름
    private static final String SUMMARY_SLOT = "summary";
    private static final String HOURS_SLOT = "openingHours";
    private static final String CLOSED_DAYS_SLOT = "closedDays";
    private static final String ADDRESS_SLOT = "address";
    private static final String PRICE_SLOT = "priceText";
    private static final String VENUE_SLOT = "venue";
    private static final String AUDIENCE_SLOT = "audience";
    private static final String RESERVATION_SLOT = "reservationStatus";

    private final PlaceTextTranslator placeTextTranslator;

    /**
     * 공식 장소 > 화면 언어 글로 바꾼 사본 (한글이 없으면 그대로, 번역 실패는 원문 유지)
     */
    OfficialPlaceView localize(OfficialPlaceView official, String language) {
        OfficialPlaceExtras extras = official.extras();
        Map<String, String> sourceTextBySlot = new LinkedHashMap<>();
        Map<String, String> resolvedTextBySlot = new LinkedHashMap<>();
        collectText(SUMMARY_SLOT, official.summary(), language, sourceTextBySlot, resolvedTextBySlot);
        collectText(HOURS_SLOT, official.operatingHours(), language, sourceTextBySlot, resolvedTextBySlot);
        collectText(ADDRESS_SLOT, official.address(), language, sourceTextBySlot, resolvedTextBySlot);
        if (extras != null) {
            collectText(CLOSED_DAYS_SLOT, extras.closedDays(), language, sourceTextBySlot, resolvedTextBySlot);
            collectText(PRICE_SLOT, extras.priceText(), language, sourceTextBySlot, resolvedTextBySlot);
            collectText(VENUE_SLOT, extras.venue(), language, sourceTextBySlot, resolvedTextBySlot);
            collectText(AUDIENCE_SLOT, extras.audience(), language, sourceTextBySlot, resolvedTextBySlot);
            collectText(RESERVATION_SLOT, extras.reservationStatus(), language, sourceTextBySlot, resolvedTextBySlot);
        }
        if (sourceTextBySlot.isEmpty() && resolvedTextBySlot.isEmpty()) {
            return official;
        }
        Map<String, String> translatedTextBySlot = findTranslatedTexts(official.contentId(), language, sourceTextBySlot);
        resolvedTextBySlot.putAll(translatedTextBySlot);
        OfficialPlaceExtras localizedExtras = extras == null ? null : extras.withLocalizedTexts(
                resolvedTextBySlot.getOrDefault(CLOSED_DAYS_SLOT, extras.closedDays()),
                resolvedTextBySlot.getOrDefault(AUDIENCE_SLOT, extras.audience()),
                resolvedTextBySlot.getOrDefault(PRICE_SLOT, extras.priceText()),
                resolvedTextBySlot.getOrDefault(VENUE_SLOT, extras.venue()),
                resolvedTextBySlot.getOrDefault(RESERVATION_SLOT, extras.reservationStatus()));
        return official.withLocalizedTexts(
                resolvedTextBySlot.getOrDefault(SUMMARY_SLOT, official.summary()),
                resolvedTextBySlot.getOrDefault(ADDRESS_SLOT, official.address()),
                resolvedTextBySlot.getOrDefault(HOURS_SLOT, official.operatingHours()),
                localizedExtras, !translatedTextBySlot.isEmpty());
    }

    // 한글이 남은 글만 모음: 낱말 표로 끝나면 바로 확정, 아니면 번역 대상
    private static void collectText(
            String slotName, String text, String language, Map<String, String> sourceTextBySlot,
            Map<String, String> resolvedTextBySlot) {
        if (!ScreenLanguageText.containsHangul(text)) {
            return;
        }
        String termTranslatedText = OpeningHoursTermTranslations.translate(text, language);
        boolean isTermTableSlot = HOURS_SLOT.equals(slotName) || CLOSED_DAYS_SLOT.equals(slotName);
        if (isTermTableSlot && OpeningHoursTermTranslations.isFullyTranslated(termTranslatedText)) {
            resolvedTextBySlot.put(slotName, termTranslatedText);
        } else {
            sourceTextBySlot.put(slotName, text);
        }
    }

    private Map<String, String> findTranslatedTexts(String contentId, String language, Map<String, String> sourceTextBySlot) {
        if (sourceTextBySlot.isEmpty() || contentId == null) {
            return Map.of();
        }
        try {
            return placeTextTranslator.findStoredOrTranslateInBackground(contentId, language, sourceTextBySlot);
        } catch (RuntimeException failure) {
            // 번역 실패가 결과 응답을 막지 않음
            log.warn("[official text] localize skipped : {}", failure.getClass().getSimpleName());
            return Map.of();
        }
    }
}
