package kr.twinfang.seoulit.nearby;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyDouble;
import static org.mockito.ArgumentMatchers.anyInt;
import static org.mockito.ArgumentMatchers.anyList;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.util.List;
import java.util.Optional;
import kr.twinfang.seoulit.analysis.AnalysisResultStore;
import kr.twinfang.seoulit.common.SeoulitException;
import kr.twinfang.seoulit.visitseoul.VisitSeoulMcpClient;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;

class NearbyServiceTest {

    private final VisitSeoulMcpClient visitSeoulMcpClient = mock(VisitSeoulMcpClient.class);
    private final NearbyNameLocalizer nearbyNameLocalizer = mock(NearbyNameLocalizer.class);
    private final NearbyOpeningHoursLocalizer nearbyOpeningHoursLocalizer = mock(NearbyOpeningHoursLocalizer.class);
    private final NearbyService nearbyService = new NearbyService(
            visitSeoulMcpClient, mock(AnalysisResultStore.class), mock(NearbyDetailLocalizer.class), nearbyNameLocalizer,
            nearbyOpeningHoursLocalizer);

    // 이름·운영시간 변환은 응답을 그대로 돌려주는 것으로 대체
    @org.junit.jupiter.api.BeforeEach
    void passNamesThrough() {
        when(nearbyNameLocalizer.localize(any(), anyString())).thenAnswer(call -> call.getArgument(0));
        when(nearbyOpeningHoursLocalizer.localize(any(), anyString())).thenAnswer(call -> call.getArgument(0));
    }

    @Test
    void returnsAttractionsAndProgramsFromSeparateSearches() throws JsonProcessingException {
        when(visitSeoulMcpClient.findFacilities(anyDouble(), anyDouble(), anyString(), any()))
                .thenReturn(Optional.empty());
        when(visitSeoulMcpClient.searchNearbyPlaces(
                anyDouble(), anyDouble(), anyList(), anyInt(), anyString(), any()))
                .thenReturn(Optional.empty());
        answerSearch("attraction", "{\"items\": [{\"title\": \"창덕궁\", \"address\": \"종로구\", \"walkMinutes\": 5}]}");
        answerSearch("program", "{\"items\": [{\"title\": \"한지 공예\", \"venue\": \"공예박물관\"}]}");

        NearbyResponse response = nearbyService.findNearby(37.5742, 126.9895, "ko");

        assertThat(response.attractions())
                .usingRecursiveFieldByFieldElementComparatorIgnoringFields("raw")
                .containsExactly(new NearbyResponse.NearbyPlace(null, "창덕궁", "종로구", null, 5, null, null, null,
                        null, null, null, null, null, null, null, null));
        assertThat(response.programs())
                .usingRecursiveFieldByFieldElementComparatorIgnoringFields("raw")
                .containsExactly(new NearbyResponse.NearbyPlace(null, "한지 공예", null, "공예박물관", null, null, null, null,
                        null, null, null, null, null, null, null, null));
        // 조회하지 못한 묶음은 빈 목록
        assertThat(response.restaurants()).isEmpty();
        assertThat(response.events()).isEmpty();
    }

    @Test
    void passesSourceImageAsSecureUrl() throws JsonProcessingException {
        String responseJson = "{\"items\": [{\"title\": \"가\", \"imageUrl\": \"http://tong.visitkorea.or.kr/a.jpg\"},"
                + "{\"title\": \"나\", \"imageUrl\": \"https://tong.visitkorea.or.kr/b.jpg\"},"
                + "{\"title\": \"다\", \"imageUrl\": null}]}";

        assertThat(NearbyService.toPlaces(Optional.of(new ObjectMapper().readTree(responseJson)), "ko"))
                .extracting(NearbyResponse.NearbyPlace::imageUrl)
                .containsExactly("https://tong.visitkorea.or.kr/a.jpg", "https://tong.visitkorea.or.kr/b.jpg", null);
    }

    // 출처 ID 안에 하이픈이 있는 공공 예약 프로그램 (program-XML-JG251201)
    @Test
    void acceptsPlaceIdWithHyphenInsideSourceId() {
        when(visitSeoulMcpClient.fetchPlace(eq("program-XML-JG251201"), anyString(), any()))
                .thenReturn(Optional.empty());

        assertThat(nearbyService.findNearbyDetail("program-XML-JG251201", "de")).isNotNull();
    }

    @Test
    void rejectsPlaceIdOutsideKnownFormat() {
        for (String placeId : List.of("shop-123", "tour-", "tour--1", "tour-../1", "program-a b")) {
            assertThatThrownBy(() -> nearbyService.findNearbyDetail(placeId, "ko"))
                    .isInstanceOf(SeoulitException.class);
        }
    }

    @Test
    void passesBasicPlaceValuesInDetail() throws JsonProcessingException {
        String placeJson = "{\"title\": \"창덕궁\", \"imageUrl\": \"http://tong.visitkorea.or.kr/a.jpg\","
                + "\"address\": \"종로구 율곡로\", \"venue\": \"본관\", \"category\": \"attraction\", \"subcategory\": \"restaurant\","
                + "\"source\": \"tourApi\", \"homepage\": \"https://example.com\","
                + "\"period\": {\"startsOn\": \"2026-01-01\", \"endsOn\": \"2026-02-01\"},"
                + "\"price\": {\"isFree\": false, \"text\": \"3000원\"}, \"openingHours\": \"09:00-18:00\","
                + "\"location\": {\"latitude\": 37.5792, \"longitude\": 126.991},"
                + "\"openStatus\": {\"state\": \"open\", \"opensAt\": \"09:00\", \"closesAt\": \"18:00\"}}";

        NearbyDetailResponse.BasicPlace basicPlace =
                NearbyService.toDetail(Optional.of(new ObjectMapper().readTree(placeJson)), "ko").place();

        assertThat(basicPlace.title()).isEqualTo("창덕궁");
        // 목록과 같은 변환: http 사진은 https 로
        assertThat(basicPlace.imageUrl()).isEqualTo("https://tong.visitkorea.or.kr/a.jpg");
        assertThat(basicPlace.categoryCode()).isEqualTo("attraction");
        assertThat(basicPlace.categoryName()).isEqualTo(TourismCategoryNames.toDisplayName("restaurant", "ko"));
        assertThat(basicPlace.isFree()).isFalse();
        assertThat(basicPlace.priceText()).isEqualTo("3000원");
        assertThat(basicPlace.startsOn()).isEqualTo("2026-01-01");
        assertThat(basicPlace.endsOn()).isEqualTo("2026-02-01");
        assertThat(basicPlace.latitude()).isEqualTo(37.5792);
        assertThat(basicPlace.longitude()).isEqualTo(126.991);
        assertThat(basicPlace.openStatus().state()).isEqualTo("open");
        assertThat(basicPlace.openStatus().closesAt()).isEqualTo("18:00");
    }

    @Test
    void leavesMissingBasicPlaceValuesNull() throws JsonProcessingException {
        NearbyDetailResponse detail =
                NearbyService.toDetail(Optional.of(new ObjectMapper().readTree("{\"title\": \"가\"}")), "ko");

        assertThat(detail.place().latitude()).isNull();
        assertThat(detail.place().openStatus()).isNull();
        assertThat(detail.place().imageUrl()).isNull();
        // 조회 실패는 장소 기본 값 없음 (기존 필드는 그대로 비어 있음)
        assertThat(NearbyService.toDetail(Optional.empty(), "ko").place()).isNull();
    }

    // 시설의 주소·전화·속성 전달, URL 인코딩된 전화 해석
    @Test
    void passesFacilityContactAndAttributes() throws JsonProcessingException {
        String responseJson = "{\"facilities\": [{\"type\": \"toilet\", \"name\": \"가\", \"walkMinutes\": 1,"
                + "\"distanceMeters\": 21, \"address\": \"종로 194-7\", \"phone\": \"%ED%95%A9%EB%8F%99+%3A+02-1\","
                + "\"openingHours\": null, \"attributes\": {\"accessible\": true, \"stopNumber\": \"01915\"}}]}";

        NearbyResponse.NearbyFacility facility =
                NearbyService.toFacilities(Optional.of(new ObjectMapper().readTree(responseJson)), "ko").get(0);

        assertThat(facility.phone()).isEqualTo("합동 : 02-1");
        assertThat(facility.address()).isEqualTo("종로 194-7");
        assertThat(facility.openingHours()).isNull();
        assertThat(facility.attributes().accessible()).isTrue();
        assertThat(facility.attributes().stopNumber()).isEqualTo("01915");
        assertThat(facility.attributes().lines()).isEmpty();
    }

    private void answerSearch(String category, String responseJson) throws JsonProcessingException {
        when(visitSeoulMcpClient.searchNearbyPlaces(
                anyDouble(), anyDouble(), eq(List.of(category)), anyInt(), anyString(), any()))
                .thenReturn(Optional.of(new ObjectMapper().readTree(responseJson)));
    }

    
    @Nested
    class TourismCategoryNamesTest {

    @Test
    void convertsEveryCodeToKoreanName() {
        assertThat(TourismCategoryNames.toDisplayName("AC", "ko")).isEqualTo("숙박");
        assertThat(TourismCategoryNames.toDisplayName("EV", "ko")).isEqualTo("축제·공연·행사");
        assertThat(TourismCategoryNames.toDisplayName("EX", "ko")).isEqualTo("체험관광");
        assertThat(TourismCategoryNames.toDisplayName("FD", "ko")).isEqualTo("음식");
        assertThat(TourismCategoryNames.toDisplayName("HS", "ko")).isEqualTo("역사관광");
        assertThat(TourismCategoryNames.toDisplayName("LS", "ko")).isEqualTo("레포츠");
        assertThat(TourismCategoryNames.toDisplayName("NA", "ko")).isEqualTo("자연관광");
        assertThat(TourismCategoryNames.toDisplayName("SH", "ko")).isEqualTo("쇼핑");
        assertThat(TourismCategoryNames.toDisplayName("VE", "ko")).isEqualTo("문화관광");
    }

    @Test
    void convertsCodesToEnglishName() {
        assertThat(TourismCategoryNames.toDisplayName("FD", "en")).isEqualTo("Food");
        assertThat(TourismCategoryNames.toDisplayName("EV", "en")).isEqualTo("Festival & Event");
        assertThat(TourismCategoryNames.toDisplayName("VE", "en")).isEqualTo("Culture");
    }

    @Test
    void hidesUnknownCodes() {
        assertThat(TourismCategoryNames.toDisplayName("ZZ", "ko")).isNull();
        assertThat(TourismCategoryNames.toDisplayName("XYZ", "en")).isNull();
    }

    @Test
    void keepsAlreadyNamedValues() {
        assertThat(TourismCategoryNames.toDisplayName("축제-문화/예술", "ko")).isEqualTo("축제-문화/예술");
        assertThat(TourismCategoryNames.toDisplayName("Museum", "en")).isEqualTo("Museum");
        assertThat(TourismCategoryNames.toDisplayName("축제", "en")).isNull();
        assertThat(TourismCategoryNames.toDisplayName(null, "ko")).isNull();
        assertThat(TourismCategoryNames.toDisplayName(" ", "ko")).isNull();
    }
}
}
