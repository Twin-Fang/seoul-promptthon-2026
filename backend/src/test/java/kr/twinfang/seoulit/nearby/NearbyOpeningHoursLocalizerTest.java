package kr.twinfang.seoulit.nearby;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.util.List;
import java.util.Map;
import kr.twinfang.seoulit.placelanguage.PlaceTextTranslator;
import org.junit.jupiter.api.Test;

class NearbyOpeningHoursLocalizerTest {

    private final PlaceTextTranslator placeTextTranslator = mock(PlaceTextTranslator.class);
    private final NearbyOpeningHoursLocalizer localizer = new NearbyOpeningHoursLocalizer(placeTextTranslator);

    private static NearbyResponse.NearbyPlace place(String id, String openingHours) {
        return new NearbyResponse.NearbyPlace(
                id, "Cafe", null, null, null, null, null, null, null, null, null, null, null, openingHours, null, null);
    }

    private static NearbyResponse response(NearbyResponse.NearbyPlace... restaurants) {
        return new NearbyResponse(List.of(), List.of(restaurants), List.of(), List.of(), List.of());
    }

    // 맛집 카드 운영시간: 낱말 표로 끝나면 번역기를 부르지 않음
    @Test
    void convertsRestaurantHoursWithTermTable() {
        NearbyResponse localized = localizer.localize(
                response(place("tour-1", "평일 09:00~18:00 (마지막 주문 17:30)"), place("tour-2", "주말 09:00~21:00")), "zh-CN");

        assertThat(localized.restaurants()).extracting(NearbyResponse.NearbyPlace::openingHours)
                .containsExactly("工作日 09:00~18:00 (最后点单 17:30)", "周末 09:00~21:00");
        verify(placeTextTranslator, never()).findStoredOrTranslateInBackground(any(), any(), any());
    }

    // 낱말 표로 안 끝난 문구는 저장된 번역을 쓰고, 없으면 원문 유지
    @Test
    void usesStoredTranslationOrKeepsOriginal() {
        when(placeTextTranslator.findStoredOrTranslateInBackground(any(), any(), any()))
                .thenReturn(Map.of("openingHours", "Open until sunset"))
                .thenReturn(Map.of());

        NearbyResponse localized = localizer.localize(
                response(place("tour-1", "해 질 때까지"), place("tour-2", "해 질 때까지 영업")), "en");

        assertThat(localized.restaurants()).extracting(NearbyResponse.NearbyPlace::openingHours)
                .containsExactly("Open until sunset", "해 질 때까지 영업");
    }

    @Test
    void doesNothingForKoreanScreen() {
        NearbyResponse source = response(place("tour-1", "평일 09:00"));

        assertThat(localizer.localize(source, "ko")).isSameAs(source);
    }
}
