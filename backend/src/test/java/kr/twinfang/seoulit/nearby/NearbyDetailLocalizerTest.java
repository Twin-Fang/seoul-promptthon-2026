package kr.twinfang.seoulit.nearby;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import kr.twinfang.seoulit.officialinfo.OfficialInfoResponse;
import kr.twinfang.seoulit.officialinfo.OfficialInfoService;
import kr.twinfang.seoulit.placelanguage.PlaceTextTranslator;
import org.junit.jupiter.api.Test;

class NearbyDetailLocalizerTest {

    private static final String PLACE_JSON = """
            {"id":"tour-129734","category":"attraction","title":"두산아트센터","language":"ko",
             "summary":"두산 창립 기념 공간","address":"서울특별시 종로구 종로33길 15","openingHours":"공연별로 상이함",
             "closedDays":"공연별로 상이함","homepage":"www.doosanartcenter.com",
             "accessibility":{"elevator":"엘리베이터 있음","wheelchair":"대여가능 (수동 2대)"},
             "subway":[{"name":"チョンノオガ","lines":["1호선"],"distanceMeters":121,"walkMinutes":2}]}""";

    private final OfficialInfoService officialInfoService = mock(OfficialInfoService.class);
    private final PlaceTextTranslator translator = mock(PlaceTextTranslator.class);
    private final NearbyDetailLocalizer localizer = new NearbyDetailLocalizer(officialInfoService, translator);
    private final ObjectMapper objectMapper = new ObjectMapper();

    private NearbyDetailResponse localize(String language) throws Exception {
        JsonNode place = objectMapper.readTree(PLACE_JSON);
        return localizer.localize("tour-129734", language, place, NearbyService.toDetail(Optional.of(place), language));
    }

    private static OfficialInfoResponse officialResponse(String language, boolean isTranslated) {
        return new OfficialInfoResponse("ok", new OfficialInfoResponse.Info(
                language, "トサンアートセンター", "短い紹介", "公演により異なる", "公演により異なる", null,
                "ソウル市チョンノ区", "+82-2-708-5001", null, null, null, List.of(), "詳しい紹介", null, null, List.of(),
                isTranslated, null));
    }

    // 재단에 일본어가 있으면 재단 글을 쓰고 표시 없음 (고정 문구는 번역표, 남은 한글만 번역 대상)
    @Test
    void usesFoundationJapaneseAndShowsNoAiMarkWhenNothingIsTranslated() throws Exception {
        when(officialInfoService.findOfficialInfo("tour-129734", "ja")).thenReturn(officialResponse("ja", false));
        when(translator.translate(any(), any(), any())).thenReturn(Map.of());

        NearbyDetailResponse detail = localize("ja");

        assertThat(detail.place().title()).isEqualTo("トサンアートセンター");
        assertThat(detail.summary()).isEqualTo("詳しい紹介");
        assertThat(detail.closedDays()).isEqualTo("公演により異なる");
        assertThat(detail.phone()).isEqualTo("+82-2-708-5001");
        assertThat(detail.accessibility().elevator()).isEqualTo("エレベーターあり");
        assertThat(detail.subway().get(0).lines()).containsExactly("1号線");
        assertThat(detail.isTranslated()).isFalse();
    }

    // 번역한 값이 있으면 표시는 하나(응답 전체에 isTranslated 1개), 이름은 "번역 (한국어)"
    @Test
    void marksTranslatedOnlyWhenSomethingIsTranslatedFromDataServer() throws Exception {
        when(officialInfoService.findOfficialInfo("tour-129734", "es")).thenReturn(new OfficialInfoResponse("notFound", null));
        when(translator.translate(eq("tour-129734"), eq("es"), any()))
                .thenReturn(Map.of("title", "Centro de Arte Doosan", "summary", "Espacio conmemorativo"));

        NearbyDetailResponse detail = localize("es");

        assertThat(detail.place().title()).isEqualTo("Centro de Arte Doosan (두산아트센터)");
        assertThat(detail.summary()).isEqualTo("Espacio conmemorativo");
        // 번역 못 받은 칸은 원문
        assertThat(detail.place().address()).isEqualTo("서울특별시 종로구 종로33길 15");
        assertThat(detail.isTranslated()).isTrue();
    }

    // 번역 실패: 원문을 보이고 표시 없음
    @Test
    void showsOriginalAndNoMarkWhenTranslationFails() throws Exception {
        when(officialInfoService.findOfficialInfo(any(), any())).thenThrow(new IllegalStateException("down"));
        when(translator.translate(any(), any(), any())).thenReturn(Map.of());

        NearbyDetailResponse detail = localize("ja");

        assertThat(detail.place().title()).isEqualTo("두산아트센터");
        assertThat(detail.isTranslated()).isFalse();
    }

    // 재단 정보가 번역본(AI)이면 표시
    @Test
    void marksTranslatedWhenFoundationTextWasTranslated() throws Exception {
        when(officialInfoService.findOfficialInfo("tour-129734", "zh-CN")).thenReturn(officialResponse("zh-CN", true));
        when(translator.translate(any(), any(), any())).thenReturn(Map.of());

        assertThat(localize("zh-CN").isTranslated()).isTrue();
    }
}
