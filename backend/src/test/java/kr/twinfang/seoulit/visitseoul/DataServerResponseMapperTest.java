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
                 "updatedAt":"2026-12-10T08:15:22.794Z","phone":"02-2267-0291","closedDays":"일요일",
                 "imageUrl":"http://tong.visitkorea.or.kr/a.jpg","price":{"isFree":true,"text":null},"period":null,
                 "accessibility":{"wheelchair":"대여 가능","elevator":null},
                 "titles":[{"language":"en","title":"Gwangjang Market"}]}""";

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
        assertThat(view.extras().phone()).isEqualTo("02-2267-0291");
        assertThat(view.extras().closedDays()).isEqualTo("일요일");
        assertThat(view.extras().imageUrl()).isEqualTo("https://tong.visitkorea.or.kr/a.jpg");
        assertThat(view.extras().isFree()).isTrue();
        assertThat(view.extras().startsOn()).isNull();
        assertThat(view.extras().accessibility()).containsOnlyKeys("wheelchair");
        assertThat(view.extras().titles()).extracting(OfficialPlaceExtras.LocalizedTitle::title)
                .containsExactly("Gwangjang Market");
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

    // status publicData·mapData > 해당 목록의 첫 번째를 위치 확인 가게로
    @Test
    void readsLocatedPlaceFromBusinessesAndMapPlaces() throws Exception {
        String matched = """
                {"status":"mapData","places":[],
                 "businesses":[{"id":"b-1","name":"어니언","businessType":"카페","address":"서울 종로구",
                   "location":{"latitude":37.57,"longitude":126.98},"phone":"02-000-0000"}],
                 "mapPlaces":[{"id":"1","name":"어니언 안국","category":"카페","address":"서울 종로구 계동길 5",
                   "location":{"latitude":37.577,"longitude":126.986},"phone":null,
                   "url":"https://place.map.kakao.com/1"}]}""";

        LocatedPlace mapPlace = mapper.toMatchAnswer(objectMapper.readTree(matched)).locatedPlace();
        LocatedPlace business = mapper
                .toMatchAnswer(objectMapper.readTree(matched.replace("\"mapData\"", "\"publicData\"")))
                .locatedPlace();

        assertThat(mapPlace.name()).isEqualTo("어니언 안국");
        assertThat(mapPlace.phone()).isNull();
        assertThat(mapPlace.mapUrl()).isEqualTo("https://place.map.kakao.com/1");
        assertThat(business.name()).isEqualTo("어니언");
        assertThat(business.businessType()).isEqualTo("카페");
        assertThat(mapper.toMatchAnswer(objectMapper.readTree(matched.replace("\"mapData\"", "\"unconfirmed\"")))
                .locatedPlace()).isNull();
    }

    @Test
    void keepsDataServerIdsAsBaseId() {
        assertThat(ContentIdParser.toBaseId("tour-132183")).isEqualTo("tour-132183");
        assertThat(ContentIdParser.toBaseId("ENP031927")).isEqualTo("031927");
    }
}
