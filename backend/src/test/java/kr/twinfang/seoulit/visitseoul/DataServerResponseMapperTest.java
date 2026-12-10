package kr.twinfang.seoulit.visitseoul;

import static org.assertj.core.api.Assertions.assertThat;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;

class DataServerResponseMapperTest {

    private final ObjectMapper objectMapper = new ObjectMapper();
    private final DataServerResponseMapper mapper = new DataServerResponseMapper(objectMapper);

    // get_place 응답 > 기존 상세 형식 (OfficialPlaceView가 그대로 읽음)
    @Test
    void convertsPlaceDetailIntoOfficialPlaceView() throws Exception {
        String placeDetail = """
                {"id":"tour-132183","category":"shopping","title":"광장시장","language":"ko","summary":null,
                 "address":"서울특별시 종로구 창경궁로 88","location":{"latitude":37.5701,"longitude":126.9998},
                 "openingHours":null,"availableLanguages":["en","ja","ko"],
                 "subway":[{"name":"종로5가","lines":["1호선"],"distanceMeters":202,"walkMinutes":3}],
                 "updatedAt":"2026-12-10T08:15:22.794Z"}""";

        OfficialPlaceView view = OfficialPlaceView.fromDetail(mapper.toDetail(objectMapper.readTree(placeDetail)));

        assertThat(view.contentId()).isEqualTo("tour-132183");
        assertThat(view.baseId()).isEqualTo("tour-132183");
        assertThat(view.title()).isEqualTo("광장시장");
        assertThat(view.address()).isEqualTo("서울특별시 종로구 창경궁로 88");
        assertThat(view.latitude()).isEqualTo(37.5701);
        assertThat(view.subwayInfo()).isEqualTo("종로5가 (1호선) 202m");
        assertThat(view.operatingHours()).isNull();
        assertThat(view.availableLanguages()).containsExactly("ko", "en", "ja");
        assertThat(view.sourceFetchedAt()).isNotNull();
    }

    // status official > 첫 번째 장소가 확정
    @Test
    void confirmsFirstPlaceOnlyWhenStatusIsOfficial() throws Exception {
        String official = """
                {"status":"official","places":[
                  {"id":"tour-132183","category":"shopping","title":"광장시장","language":"ko","summary":null,
                   "address":"서울","location":{"latitude":37.5,"longitude":126.9},"score":1.0,"matchType":"name"},
                  {"id":"tour-2","category":"shopping","title":"비슷한 곳","language":"ko","location":null,
                   "score":0.3,"matchType":"semantic"}]}""";

        PlaceMatchAnswer answer = mapper.toMatchAnswer(objectMapper.readTree(official));

        assertThat(answer.confirmedContentId()).isEqualTo("tour-132183");
        assertThat(answer.hits()).extracting(hit -> hit.candidate().contentId()).containsExactly("tour-132183", "tour-2");
        assertThat(answer.hits().get(1).isSemantic()).isTrue();
        assertThat(answer.hits().get(1).candidate().latitude()).isNull();
        assertThat(mapper.toMatchAnswer(objectMapper.readTree(official.replace("\"official\"", "\"unconfirmed\"")))
                .confirmedContentId()).isNull();
    }

    @Test
    void keepsDataServerIdsAsBaseId() {
        assertThat(ContentIdParser.toBaseId("tour-132183")).isEqualTo("tour-132183");
        assertThat(ContentIdParser.toBaseId("ENP031927")).isEqualTo("031927");
    }
}
