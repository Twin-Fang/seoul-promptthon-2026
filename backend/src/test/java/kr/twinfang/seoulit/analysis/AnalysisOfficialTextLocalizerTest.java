package kr.twinfang.seoulit.analysis;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.util.List;
import java.util.Map;
import kr.twinfang.seoulit.placelanguage.PlaceTextTranslator;
import kr.twinfang.seoulit.visitseoul.OfficialPlaceExtras;
import kr.twinfang.seoulit.visitseoul.OfficialPlaceView;
import org.junit.jupiter.api.Test;

class AnalysisOfficialTextLocalizerTest {

    private final PlaceTextTranslator placeTextTranslator = mock(PlaceTextTranslator.class);
    private final AnalysisOfficialTextLocalizer localizer = new AnalysisOfficialTextLocalizer(placeTextTranslator);

    private static OfficialPlaceView official(String summary, String operatingHours, String closedDays) {
        OfficialPlaceExtras extras = new OfficialPlaceExtras(
                null, null, null, closedDays, null, null, null, null, null, null, null, null, List.of(), null);
        return new OfficialPlaceView(
                "tour-129734", "129734", "Seoul Forest", summary, null, null, operatingHours, null, null,
                List.of(), List.of(), null, extras);
    }

    // 낱말 표로 끝나는 운영시간·휴무는 번역기를 부르지 않고 AI 번역 표시도 없음
    @Test
    void convertsHoursAndClosedDaysWithTermTableOnly() {
        OfficialPlaceView localized = localizer.localize(official(null, "평일 09:00~18:00 (마지막 주문 17:30)", "연중무휴"), "en");

        assertThat(localized.operatingHours()).isEqualTo("Weekdays 09:00~18:00 (Last order 17:30)");
        assertThat(localized.extras().closedDays()).isEqualTo("Open year-round");
        assertThat(localized.isTranslated()).isFalse();
        verify(placeTextTranslator, never()).findStoredOrTranslateInBackground(any(), any(), any());
    }

    // 저장된 번역이 있으면 소개를 바꾸고 AI 번역 표시를 켬 (장소 페이지와 같은 번역기·장소 ID)
    @Test
    void usesStoredTranslationForSummary() {
        when(placeTextTranslator.findStoredOrTranslateInBackground(eq("tour-129734"), eq("de"), any()))
                .thenReturn(Map.of("summary", "Der Seoul-Wald wurde 2005 eröffnet."));

        OfficialPlaceView localized = localizer.localize(official("2005년 문을 연 서울숲", null, null), "de");

        assertThat(localized.summary()).isEqualTo("Der Seoul-Wald wurde 2005 eröffnet.");
        assertThat(localized.isTranslated()).isTrue();
    }

    // 번역이 아직 없으면 원문 그대로 나가고 표시는 켜지지 않음 (뒤에서 번역은 번역기가 시작)
    @Test
    void keepsOriginalWhileTranslationIsPending() {
        when(placeTextTranslator.findStoredOrTranslateInBackground(any(), any(), any())).thenReturn(Map.of());

        OfficialPlaceView localized = localizer.localize(official("2005년 문을 연 서울숲", null, null), "fr");

        assertThat(localized.summary()).isEqualTo("2005년 문을 연 서울숲");
        assertThat(localized.isTranslated()).isFalse();
    }

    @Test
    void keepsOriginalWhenTranslatorFails() {
        when(placeTextTranslator.findStoredOrTranslateInBackground(any(), any(), any()))
                .thenThrow(new IllegalStateException("down"));

        assertThat(localizer.localize(official("별마당 도서관", "생태숲 : 05:30~21:30", null), "ru").summary())
                .isEqualTo("별마당 도서관");
    }

    @Test
    void leavesTextWithoutKoreanUntouched() {
        OfficialPlaceView source = official("Opened in 2005", "09:00~18:00", "Mondays");

        assertThat(localizer.localize(source, "en")).isSameAs(source);
    }
}
