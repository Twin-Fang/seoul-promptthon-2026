package kr.twinfang.seoulit.nearby;

import static org.assertj.core.api.Assertions.assertThat;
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
import kr.twinfang.seoulit.visitseoul.VisitSeoulMcpClient;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;

class NearbyServiceTest {

    private final VisitSeoulMcpClient visitSeoulMcpClient = mock(VisitSeoulMcpClient.class);
    private final NearbyService nearbyService =
            new NearbyService(visitSeoulMcpClient, mock(AnalysisResultStore.class));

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

    // 시설의 주소·전화·속성 전달, URL 인코딩된 전화 해석
    @Test
    void passesFacilityContactAndAttributes() throws JsonProcessingException {
        String responseJson = "{\"facilities\": [{\"type\": \"toilet\", \"name\": \"가\", \"walkMinutes\": 1,"
                + "\"distanceMeters\": 21, \"address\": \"종로 194-7\", \"phone\": \"%ED%95%A9%EB%8F%99+%3A+02-1\","
                + "\"openingHours\": null, \"attributes\": {\"accessible\": true, \"stopNumber\": \"01915\"}}]}";

        NearbyResponse.NearbyFacility facility =
                NearbyService.toFacilities(Optional.of(new ObjectMapper().readTree(responseJson))).get(0);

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
