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
                .containsExactly(new NearbyResponse.NearbyPlace(null, "창덕궁", "종로구", null, 5, null, null, null,
                        null, null, null, null, null, null, null));
        assertThat(response.programs())
                .containsExactly(new NearbyResponse.NearbyPlace(null, "한지 공예", null, "공예박물관", null, null, null, null,
                        null, null, null, null, null, null, null));
        // 조회하지 못한 묶음은 빈 목록
        assertThat(response.restaurants()).isEmpty();
        assertThat(response.events()).isEmpty();
    }

    @Test
    void passesSourceImageAsSecureUrl() throws JsonProcessingException {
        String responseJson = "{\"items\": [{\"title\": \"가\", \"imageUrl\": \"http://tong.visitkorea.or.kr/a.jpg\"},"
                + "{\"title\": \"나\", \"imageUrl\": \"https://tong.visitkorea.or.kr/b.jpg\"},"
                + "{\"title\": \"다\", \"imageUrl\": null}]}";

        assertThat(NearbyService.toPlaces(Optional.of(new ObjectMapper().readTree(responseJson))))
                .extracting(NearbyResponse.NearbyPlace::imageUrl)
                .containsExactly("https://tong.visitkorea.or.kr/a.jpg", "https://tong.visitkorea.or.kr/b.jpg", null);
    }

    private void answerSearch(String category, String responseJson) throws JsonProcessingException {
        when(visitSeoulMcpClient.searchNearbyPlaces(
                anyDouble(), anyDouble(), eq(List.of(category)), anyInt(), anyString(), any()))
                .thenReturn(Optional.of(new ObjectMapper().readTree(responseJson)));
    }
}
