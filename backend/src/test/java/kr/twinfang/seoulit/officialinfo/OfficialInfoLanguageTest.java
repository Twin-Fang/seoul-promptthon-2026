package kr.twinfang.seoulit.officialinfo;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyDouble;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.fasterxml.jackson.databind.ObjectMapper;
import java.util.Map;
import java.util.Optional;
import kr.twinfang.seoulit.analysis.AnalysisResultStore;
import kr.twinfang.seoulit.config.SeoulitProperties;
import kr.twinfang.seoulit.placelanguage.PlaceTextTranslator;
import kr.twinfang.seoulit.visitseoul.VisitSeoulMcpClient;
import org.junit.jupiter.api.Test;

class OfficialInfoLanguageTest {

    private static final String PLACE = """
            {"id":"tour-129734","category":"attraction","title":"두산아트센터","language":"ko",
             "location":{"latitude":37.57,"longitude":127.0}}""";

    private final ObjectMapper objectMapper = new ObjectMapper();
    private final VisitSeoulMcpClient client = mock(VisitSeoulMcpClient.class);
    private final PlaceTextTranslator translator = mock(PlaceTextTranslator.class);
    private final OfficialInfoService service;

    OfficialInfoLanguageTest() throws Exception {
        SeoulitProperties properties = mock(SeoulitProperties.class);
        when(properties.visitSeoul()).thenReturn(new SeoulitProperties.VisitSeoul("", "", 8));
        service = new OfficialInfoService(client, mock(AnalysisResultStore.class), new OfficialInfoCache(), properties,
                new OfficialInfoLocalizer(translator));
        when(client.fetchPlace(any(), any(), any())).thenReturn(Optional.of(objectMapper.readTree(PLACE)));
    }

    private void givenOfficial(String language, String info) throws Exception {
        when(client.fetchOfficialInfo(any(), anyDouble(), anyDouble(), eq(language), any(), any()))
                .thenReturn(Optional.of(objectMapper.readTree("{\"status\":\"ok\",\"info\":" + info + "}")));
    }

    // 재단에 일본어가 있으면 그 글을 쓰고 번역하지 않음
    @Test
    void usesFoundationJapaneseWithoutTranslating() throws Exception {
        givenOfficial("ja", "{\"language\":\"ja\",\"title\":\"トサンアートセンター\",\"hours\":\"公演により異なる\"}");

        OfficialInfoResponse response = service.findOfficialInfo("tour-129734", "ja");

        assertThat(response.info().title()).isEqualTo("トサンアートセンター");
        assertThat(response.info().isTranslated()).isFalse();
        verify(translator, never()).translate(any(), any(), any());
    }

    // 재단이 영어로 대신 답한 es 요청: 영어를 그대로 보이지 않고 스페인어로 번역 (원문은 재단 한국어)
    @Test
    void translatesToSpanishWhenFoundationAnswersInEnglish() throws Exception {
        givenOfficial("en", "{\"language\":\"en\",\"title\":\"Doosan Art Center\",\"hours\":\"Varies\"}");
        givenOfficial("ko", "{\"language\":\"ko\",\"title\":\"두산아트센터\",\"hours\":\"공연별로 상이함\"}");
        when(translator.translate(eq("tour-129734"), eq("es"), any()))
                .thenReturn(Map.of("title", "Centro de Arte Doosan", "hours", "Varía según la función"));

        OfficialInfoResponse response = service.findOfficialInfo("tour-129734", "es");

        assertThat(response.info().title()).isEqualTo("Centro de Arte Doosan (두산아트센터)");
        assertThat(response.info().hours()).isEqualTo("Varía según la función");
        assertThat(response.info().language()).isEqualTo("es");
        assertThat(response.info().isTranslated()).isTrue();
        // 번역 원문은 한국어판
        verify(translator).translate(eq("tour-129734"), eq("es"), eq(Map.of("title", "두산아트센터", "hours", "공연별로 상이함")));
    }

    // 번역 실패: 재단이 준 언어판 그대로, 번역 표시 없음
    @Test
    void keepsFoundationTextWhenTranslationFails() throws Exception {
        givenOfficial("en", "{\"language\":\"en\",\"title\":\"Doosan Art Center\"}");
        givenOfficial("ko", "{\"language\":\"ko\",\"title\":\"두산아트센터\"}");
        when(translator.translate(any(), any(), any())).thenReturn(Map.of());

        OfficialInfoResponse response = service.findOfficialInfo("tour-129734", "es");

        assertThat(response.info().title()).isEqualTo("Doosan Art Center");
        assertThat(response.info().isTranslated()).isFalse();
    }
}
