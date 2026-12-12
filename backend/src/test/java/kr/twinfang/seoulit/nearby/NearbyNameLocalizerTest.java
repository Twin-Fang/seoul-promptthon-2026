package kr.twinfang.seoulit.nearby;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.util.List;
import java.util.Map;
import kr.twinfang.seoulit.officialinfo.OfficialInfoService;
import kr.twinfang.seoulit.placelanguage.PlaceTextTranslator;
import org.junit.jupiter.api.Test;

class NearbyNameLocalizerTest {

    private final PlaceTextTranslator placeTextTranslator = mock(PlaceTextTranslator.class);
    private final NearbyNameLocalizer localizer =
            new NearbyNameLocalizer(mock(OfficialInfoService.class), placeTextTranslator);

    private static NearbyResponse.NearbyPlace place(String id, String title, String titlesJson) throws Exception {
        JsonNode raw = new ObjectMapper().readTree("{\"titles\":" + titlesJson + "}");
        return new NearbyResponse.NearbyPlace(
                id, title, null, null, null, null, null, null, null, null, null, null, null, null, null, raw);
    }

    private static NearbyResponse response(NearbyResponse.NearbyPlace... restaurants) {
        return new NearbyResponse(List.of(), List.of(restaurants), List.of(), List.of(), List.of());
    }

    // 목록 이름도 같은 규칙: 번역이 아직 없으면 영어 이름, 영어도 없으면 한국어 이름
    @Test
    void usesEnglishNameWhileTranslationIsPendingThenKorean() throws Exception {
        when(placeTextTranslator.findStoredNames(any(), eq("ja"))).thenReturn(Map.of());

        NearbyResponse localized = localizer.localize(response(
                place("tour-1", "성수 구름다리", "[{\"language\":\"en\",\"title\":\"Seongsu Cloud Bridge\"}]"),
                place("tour-2", "통닭집", "[]")), "ja");

        assertThat(localized.restaurants()).extracting(NearbyResponse.NearbyPlace::title)
                .containsExactly("Seongsu Cloud Bridge (성수 구름다리)", "통닭집");
        verify(placeTextTranslator).translateNamesInBackground(any(), eq("ja"));
    }

    // 저장된 번역이 있으면 영어보다 우선
    @Test
    void prefersStoredTranslationOverEnglish() throws Exception {
        when(placeTextTranslator.findStoredNames(any(), eq("zh-TW"))).thenReturn(Map.of("tour-1", "聖水雲橋"));

        NearbyResponse localized = localizer.localize(response(
                place("tour-1", "성수 구름다리", "[{\"language\":\"en\",\"title\":\"Seongsu Cloud Bridge\"}]")), "zh-TW");

        assertThat(localized.restaurants().get(0).title()).isEqualTo("聖水雲橋 (성수 구름다리)");
    }
}
