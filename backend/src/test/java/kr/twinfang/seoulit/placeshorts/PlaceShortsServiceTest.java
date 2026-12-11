package kr.twinfang.seoulit.placeshorts;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.RETURNS_DEEP_STUBS;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

import com.fasterxml.jackson.databind.ObjectMapper;
import java.util.ArrayList;
import java.util.List;
import kr.twinfang.seoulit.analysis.PlaceMention;
import kr.twinfang.seoulit.analysis.PlaceMentionRepository;
import kr.twinfang.seoulit.common.SeoulitException;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;

class PlaceShortsServiceTest {

    private static final String PLACE_KEY = "official:abc";

    private final PlaceMentionRepository placeMentionRepository = mock(PlaceMentionRepository.class);
    private final PlaceShortsService service =
            new PlaceShortsService(placeMentionRepository, new AppearanceSecondsReader(new ObjectMapper()));

    private PlaceMention mention(long mentionId, long videoId, String externalVideoId, String responseJson) {
        PlaceMention placeMention = mock(PlaceMention.class, RETURNS_DEEP_STUBS);
        when(placeMention.getId()).thenReturn(mentionId);
        when(placeMention.getAnalysis().getResponseJson()).thenReturn(responseJson);
        when(placeMention.getAnalysis().getVideo().getId()).thenReturn(videoId);
        when(placeMention.getAnalysis().getVideo().getExternalVideoId()).thenReturn(externalVideoId);
        when(placeMention.getAnalysis().getVideo().getTitle()).thenReturn("title " + externalVideoId);
        when(placeMention.getAnalysis().getVideo().getChannelTitle()).thenReturn("channel");
        when(placeMention.getAnalysis().getVideo().getContentLanguage()).thenReturn("ko");
        when(placeMention.getAnalysis().getVideo().getViewCount()).thenReturn(1200L);
        return placeMention;
    }

    private static String timelineJson(long mentionId, double startSeconds) {
        return "{\"timeline\":{\"places\":[{\"placeMentionId\":" + mentionId
                + ",\"appearances\":[{\"startSeconds\":" + startSeconds + ",\"endSeconds\":99}]}]}}";
    }

    private void givenCandidates(List<PlaceMention> candidates) {
        when(placeMentionRepository.findShortsCandidatesByPlaceKey(eq(PLACE_KEY), any(), any()))
                .thenReturn(candidates);
    }

    // 링크에 등장 시점(t=초) 포함, 시점 없는 영상과 같은 영상 중복은 제외
    @Test
    void buildsLinkWithAppearanceSecondsAndSkipsUnknownOrDuplicateVideos() {
        givenCandidates(List.of(
                mention(1, 10, "videoA", timelineJson(1, 42.7)),
                mention(2, 11, "videoB", "{\"places\":[]}"),
                mention(3, 10, "videoA", timelineJson(3, 5)),
                mention(4, 12, "videoC", timelineJson(4, 7))));

        List<PlaceShort> placeShorts = service.findPlaceShorts(PLACE_KEY, "current");

        assertThat(placeShorts).extracting(PlaceShort::videoId).containsExactly("videoA", "videoC");
        assertThat(placeShorts.get(0).videoUrl()).isEqualTo("https://www.youtube.com/watch?v=videoA&t=42s");
        assertThat(placeShorts.get(0).appearanceSeconds()).isEqualTo(42);
        assertThat(placeShorts.get(0).viewCount()).isEqualTo(1200L);
    }

    @Test
    void limitsResultToSixShorts() {
        List<PlaceMention> candidates = new ArrayList<>();
        for (long index = 1; index <= 9; index++) {
            candidates.add(mention(index, index, "video" + index, timelineJson(index, 1)));
        }
        givenCandidates(candidates);

        assertThat(service.findPlaceShorts(PLACE_KEY, null)).hasSize(PlaceShortsService.MAXIMUM_SHORT_COUNT);
    }

    @Test
    void passesCurrentVideoIdAsExclusionAndReturnsEmptyWhenNoCandidates() {
        givenCandidates(List.of());

        assertThat(service.findPlaceShorts(PLACE_KEY, " current ")).isEmpty();
        verify(placeMentionRepository).findShortsCandidatesByPlaceKey(eq(PLACE_KEY), eq("current"), any());
    }

    @Test
    void rejectsBlankOrTooLongPlaceKey() {
        assertThatThrownBy(() -> service.findPlaceShorts(" ", null)).isInstanceOf(SeoulitException.class);
        assertThatThrownBy(() -> service.findPlaceShorts("x".repeat(121), null))
                .isInstanceOf(SeoulitException.class);
        verifyNoInteractions(placeMentionRepository);
    }

    
    @Nested
    class AppearanceSecondsReaderTest {

    private final AppearanceSecondsReader reader = new AppearanceSecondsReader(new ObjectMapper());

    // 같은 장소의 등장 구간 중 가장 이른 시작 초 (소수점 버림)
    @Test
    void readsEarliestStartSecondsOfRequestedPlace() {
        String responseJson = """
                {"timeline":{"places":[
                  {"placeMentionId":1,"appearances":[{"startSeconds":30.9,"endSeconds":40},{"startSeconds":12.5,"endSeconds":20}]},
                  {"placeMentionId":2,"appearances":[{"startSeconds":3,"endSeconds":8}]}]}}
                """;

        assertThat(reader.readFirstAppearanceSeconds(responseJson, 1L)).hasValue(12);
    }

    @Test
    void returnsEmptyWhenTimelineOrAppearanceIsMissing() {
        assertThat(reader.readFirstAppearanceSeconds("{\"places\":[]}", 1L)).isEmpty();
        assertThat(reader.readFirstAppearanceSeconds(
                "{\"timeline\":{\"places\":[{\"placeMentionId\":1,\"appearances\":[]}]}}", 1L)).isEmpty();
        assertThat(reader.readFirstAppearanceSeconds(
                "{\"timeline\":{\"places\":[{\"placeMentionId\":2,\"appearances\":[{\"startSeconds\":5}]}]}}", 1L))
                .isEmpty();
    }

    @Test
    void returnsEmptyForBrokenJson() {
        assertThat(reader.readFirstAppearanceSeconds("not json", 1L)).isEmpty();
    }
}
}
