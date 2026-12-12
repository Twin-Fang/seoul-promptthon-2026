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
import kr.twinfang.seoulit.nearby.NearbyNameLocalizer;
import kr.twinfang.seoulit.placelanguage.PlaceTextTranslator;
import kr.twinfang.seoulit.visitseoul.OfficialPlaceView;
import org.junit.jupiter.api.Test;

class AnalysisPlaceNameLocalizerTest {

    private final NearbyNameLocalizer nearbyNameLocalizer = mock(NearbyNameLocalizer.class);
    private final PlaceTextTranslator placeTextTranslator = mock(PlaceTextTranslator.class);
    private final AnalysisPlaceNameLocalizer localizer = new AnalysisPlaceNameLocalizer(
            nearbyNameLocalizer, new AnalysisOfficialTextLocalizer(placeTextTranslator));

    private static AnalysisResponse.PlaceCard card(String displayName) {
        return new AnalysisResponse.PlaceCard(
                1L, "Yanghwa Bridge", displayName, "attraction", "evidence", "high", MatchStatus.UNVERIFIED,
                null, null, null, "TEXT", List.of(), null, null, List.of());
    }

    private static AnalysisResponse response(String uiLanguage, AnalysisResponse.PlaceCard... cards) {
        return new AnalysisResponse(
                1L, AnalysisStatus.SUCCEEDED, null, false, 0L, List.of(cards), List.of(), null, null, null, "share",
                null, false, List.of(), null, uiLanguage);
    }

    // 한글 이름만 번역한 이름으로 바꾸고 영어 이름은 그대로
    @Test
    void replacesOnlyKoreanDisplayNames() {
        when(nearbyNameLocalizer.translateNamesPlain(any(), eq("zh-TW"))).thenReturn(Map.of("마포대교", "麻浦大橋"));

        AnalysisResponse localized = localizer.localize(response("zh-TW", card("마포대교"), card("Seoul Forest")));

        assertThat(localized.places()).extracting(AnalysisResponse.PlaceCard::displayName)
                .containsExactly("麻浦大橋", "Seoul Forest");
    }

    @Test
    void keepsKoreanNameWhenTranslationIsMissing() {
        when(nearbyNameLocalizer.translateNamesPlain(any(), any())).thenReturn(Map.of());

        assertThat(localizer.localize(response("fr", card("통닭"))).places().get(0).displayName()).isEqualTo("통닭");
    }

    @Test
    void doesNothingForKoreanScreen() {
        localizer.localize(response("ko", card("마포대교")));

        verify(nearbyNameLocalizer, never()).translateNamesPlain(any(), any());
    }

    // 공식 지하철 안내의 노선 이름을 화면 언어로 (한국어 화면은 그대로)
    @Test
    void translatesSubwayLineNamesInOfficialSubwayInfo() {
        OfficialPlaceView official = new OfficialPlaceView(
                "tour-1", "1", "Hongdae", null, null, "홍대입구 (2호선, 경의중앙선) 241m", null, null, null,
                List.of(), List.of(), null, null);
        AnalysisResponse.PlaceCard matchedCard = new AnalysisResponse.PlaceCard(
                1L, "Hongdae", "Hongdae", "attraction", "evidence", "high", MatchStatus.MATCHED,
                official, null, null, "TEXT", List.of(), null, null, List.of());

        assertThat(localizer.localize(response("ja", matchedCard)).places().get(0).official().subwayInfo())
                .isEqualTo("홍대입구 (2号線, 京義・中央線) 241m");
        assertThat(localizer.localize(response("en", matchedCard)).places().get(0).official().subwayInfo())
                .isEqualTo("홍대입구 (Line 2, Gyeongui-Jungang Line) 241m");
        assertThat(localizer.localize(response("ko", matchedCard)).places().get(0).official().subwayInfo())
                .isEqualTo("홍대입구 (2호선, 경의중앙선) 241m");
    }

    // 저장된 역 이름 번역은 역 이름만 바꾸고 노선 이름도 화면 언어로, 번역이 없는 역은 원문 유지
    @Test
    void translatesStationNamesInOfficialSubwayInfo() {
        when(nearbyNameLocalizer.findStoredStationNamesOrQueue(any(), eq("fr"))).thenReturn(Map.of("수유(강북구청)", "Suyu (Gangbuk-gu Office)"));
        OfficialPlaceView official = new OfficialPlaceView(
                "tour-1", "1", "Artbox", null, null, "수유(강북구청) 146 m\n화계 (우이신설선) 700m", null, null, null,
                List.of(), List.of(), null, null);
        AnalysisResponse.PlaceCard matchedCard = new AnalysisResponse.PlaceCard(
                1L, "Artbox", "Artbox", "attraction", "evidence", "high", MatchStatus.MATCHED,
                official, null, null, "TEXT", List.of(), null, null, List.of());

        assertThat(localizer.localize(response("fr", matchedCard)).places().get(0).official().subwayInfo())
                .isEqualTo("Suyu (Gangbuk-gu Office) 146 m\n화계 (Ui-Sinseol Line) 700m");
    }

    // 역 이름 번역 호출이 실패해도 결과 응답은 그대로 나감
    @Test
    void keepsResponseWhenStationTranslationFails() {
        when(nearbyNameLocalizer.findStoredStationNamesOrQueue(any(), any())).thenThrow(new IllegalStateException("down"));
        OfficialPlaceView official = new OfficialPlaceView(
                "tour-1", "1", "Artbox", null, null, "서울숲 (분당선) 264m", null, null, null,
                List.of(), List.of(), null, null);
        AnalysisResponse.PlaceCard matchedCard = new AnalysisResponse.PlaceCard(
                1L, "Artbox", "Artbox", "attraction", "evidence", "high", MatchStatus.MATCHED,
                official, null, null, "TEXT", List.of(), null, null, List.of());

        assertThat(localizer.localize(response("de", matchedCard)).places().get(0).official().subwayInfo())
                .isEqualTo("서울숲 (Bundang Line) 264m");
    }

    // 이름 선택 규칙: 영어로 저장된 이름도 한국어 원문이 있으면 화면 언어로 번역 (zh-TW가 영어로 나오던 경우)
    @Test
    void translatesEnglishFallbackNameWhenKoreanSourceExists() {
        when(nearbyNameLocalizer.translateNamesPlain(any(), eq("zh-TW"))).thenReturn(Map.of("성수구름다리", "聖水雲橋"));
        OfficialPlaceView official = new OfficialPlaceView(
                "tour-1", "1", "Seongsu Cloud Bridge", null, null, null, null, null, null,
                List.of("en"), List.of(), null,
                new kr.twinfang.seoulit.visitseoul.OfficialPlaceExtras(
                        null, null, null, null, null, null, null, null, null, null, null, null,
                        List.of(new kr.twinfang.seoulit.visitseoul.OfficialPlaceExtras.LocalizedTitle("ko", "성수구름다리")), null));
        AnalysisResponse.PlaceCard englishCard = new AnalysisResponse.PlaceCard(
                1L, "성수구름다리", "Seongsu Cloud Bridge", "attraction", "evidence", "high", MatchStatus.MATCHED,
                official, null, null, "TEXT", List.of(), null, null, List.of());

        assertThat(localizer.localize(response("zh-TW", englishCard)).places().get(0).displayName()).isEqualTo("聖水雲橋");
    }

    // 번역이 없고 한국어 원문만 있어도 영어 이름이 있으면 영어, 영어도 없으면 한국어
    @Test
    void fallsBackToEnglishThenKoreanWhenTranslationIsMissing() {
        when(nearbyNameLocalizer.translateNamesPlain(any(), any())).thenReturn(Map.of());
        OfficialPlaceView official = new OfficialPlaceView(
                "tour-1", "1", "Seongsu Cloud Bridge", null, null, null, null, null, null,
                List.of("en"), List.of(), null,
                new kr.twinfang.seoulit.visitseoul.OfficialPlaceExtras(
                        null, null, null, null, null, null, null, null, null, null, null, null,
                        List.of(new kr.twinfang.seoulit.visitseoul.OfficialPlaceExtras.LocalizedTitle("ko", "성수구름다리")), null));
        AnalysisResponse.PlaceCard englishCard = new AnalysisResponse.PlaceCard(
                1L, "성수구름다리", "Seongsu Cloud Bridge", "attraction", "evidence", "high", MatchStatus.MATCHED,
                official, null, null, "TEXT", List.of(), null, null, List.of());

        assertThat(localizer.localize(response("ja", englishCard, card("통닭"))).places())
                .extracting(AnalysisResponse.PlaceCard::displayName)
                .containsExactly("Seongsu Cloud Bridge", "통닭");
    }
}
