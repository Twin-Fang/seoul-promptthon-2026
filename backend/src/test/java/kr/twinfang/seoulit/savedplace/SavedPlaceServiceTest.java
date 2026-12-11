package kr.twinfang.seoulit.savedplace;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import kr.twinfang.seoulit.analysis.AnalysisRepository;
import kr.twinfang.seoulit.common.SeoulitException;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;

/**
 * 하트 반영: 해시 저장, 중복 제외, 해제, 입력 거부
 */
class SavedPlaceServiceTest {

    private static final String CLIENT_TOKEN = "0f8b6c1e-2d4a-4c7e-9a51-3b6f0e8d1c22";

    private final SavedPlaceRepository savedPlaceRepository = mock(SavedPlaceRepository.class);
    private final AnalysisRepository analysisRepository = mock(AnalysisRepository.class);
    private final SavedPlaceService savedPlaceService =
            new SavedPlaceService(savedPlaceRepository, analysisRepository);

    @Test
    void 누르면_토큰_해시와_함께_저장하고_없는_공유_ID는_버림() {
        when(analysisRepository.findByShareId("unknown")).thenReturn(Optional.empty());

        savedPlaceService.apply(request(" 경복궁 ", "ATTRACTION", "unknown", true));

        ArgumentCaptor<SavedPlace> saved = ArgumentCaptor.forClass(SavedPlace.class);
        verify(savedPlaceRepository).save(saved.capture());
        assertThat(saved.getValue().getPlaceName()).isEqualTo("경복궁");
        assertThat(saved.getValue().getClientHash()).hasSize(64).doesNotContain(CLIENT_TOKEN);
        assertThat(saved.getValue().getShareId()).isNull();
    }

    @Test
    void 화면_언어는_정리해서_저장() {
        savedPlaceService.apply(new SavedPlaceRequest(CLIENT_TOKEN, "경복궁", "ATTRACTION", null, " zh-tw ", true));

        ArgumentCaptor<SavedPlace> saved = ArgumentCaptor.forClass(SavedPlace.class);
        verify(savedPlaceRepository).save(saved.capture());
        assertThat(saved.getValue().getUiLanguage()).isEqualTo("zh-TW");
    }

    @Test
    void 이미_누른_장소는_다시_저장하지_않음() {
        when(savedPlaceRepository.existsByClientHashAndPlaceName(anyString(), eq("경복궁"))).thenReturn(true);

        savedPlaceService.apply(request("경복궁", "ATTRACTION", null, true));

        verify(savedPlaceRepository, never()).save(any());
    }

    @Test
    void 해제하면_삭제() {
        savedPlaceService.apply(request("경복궁", null, null, false));

        verify(savedPlaceRepository).deleteByClientHashAndPlaceName(anyString(), eq("경복궁"));
    }

    @Test
    void 잘못된_입력은_거부() {
        assertRejected(request("", "ATTRACTION", null, true));
        assertRejected(request("가".repeat(201), "ATTRACTION", null, true));
        assertRejected(request("경복궁\n", "UNKNOWN", null, true));
        assertRejected(request("경복궁", "ATTRACTION", null, null));
        assertRejected(new SavedPlaceRequest("short", "경복궁", "ATTRACTION", null, "ko", true));
    }

    @Test
    void 브라우저당_상한을_넘으면_거부() {
        when(savedPlaceRepository.countByClientHash(anyString()))
                .thenReturn((long) SavedPlaceService.MAXIMUM_SAVED_PLACE_COUNT_PER_CLIENT);

        assertRejected(request("경복궁", "ATTRACTION", null, true));
    }

    @Test
    void 내_하트의_출처는_내_해시로만_조회() {
        String clientHash = kr.twinfang.seoulit.common.ClientKeyResolver.hash(CLIENT_TOKEN);
        when(savedPlaceRepository.findByClientHashAndShareIdIsNotNullOrderByIdAsc(clientHash)).thenReturn(List.of(
                SavedPlace.create(clientHash, "경복궁", SavedPlaceCategory.ATTRACTION, "share1", "ko", Instant.now())));

        assertThat(savedPlaceService.findOrigins(new SavedPlaceOriginsRequest(CLIENT_TOKEN)))
                .containsExactly(new SavedPlaceOriginResponse("경복궁", "share1"));
        assertThatThrownBy(() -> savedPlaceService.findOrigins(new SavedPlaceOriginsRequest("short")))
                .isInstanceOf(SeoulitException.class);
        assertThatThrownBy(() -> savedPlaceService.findOrigins(null)).isInstanceOf(SeoulitException.class);
    }

    private void assertRejected(SavedPlaceRequest request) {
        assertThatThrownBy(() -> savedPlaceService.apply(request)).isInstanceOf(SeoulitException.class);
    }

    private static SavedPlaceRequest request(String placeName, String category, String shareId, Boolean isSaved) {
        return new SavedPlaceRequest(CLIENT_TOKEN, placeName, category, shareId, "ko", isSaved);
    }

    
    @Nested
    class SavedPlaceStatisticsCalculatorTest {

    @Test
    void 많이_눌린_순위와_분류_날짜_영상별_수() {
        // 최근 순. 15:30Z 는 서울 시각으로 다음 날
        List<SavedPlace> savedPlaces = List.of(
                saved("a", "광장시장", SavedPlaceCategory.RESTAURANT, null, "2026-12-11T15:30:00Z"),
                saved("a", "경복궁", SavedPlaceCategory.ATTRACTION, "english", "2026-12-11T02:00:00Z"),
                saved("b", "경복궁", SavedPlaceCategory.ATTRACTION, "korean", "2026-12-11T01:00:00Z"));
        Map<String, SourceVideo> videoByShareId = Map.of(
                "english", new SourceVideo("english", "서울 여행", "https://youtu.be/abc"),
                "korean", new SourceVideo("korean", "서울 여행", "https://youtu.be/abc"));

        SavedPlaceStatisticsResponse statistics =
                SavedPlaceStatisticsCalculator.calculate(savedPlaces, videoByShareId);

        assertThat(statistics.totalCount()).isEqualTo(3);
        assertThat(statistics.visitorCount()).isEqualTo(2);
        assertThat(statistics.placeCount()).isEqualTo(2);
        assertThat(statistics.topPlaces()).extracting(SavedPlaceStatisticsResponse.RankedPlace::placeName)
                .containsExactly("경복궁", "광장시장");
        assertThat(statistics.topPlaces().get(0).videos()).singleElement()
                .extracting(SavedPlaceStatisticsResponse.SourceVideoCount::count)
                .isEqualTo(2);
        assertThat(statistics.categoryCounts()).extracting(SavedPlaceStatisticsResponse.CategoryCount::count)
                .containsExactly(2, 1, 0);
        assertThat(statistics.dailyCounts()).containsExactly(
                new SavedPlaceStatisticsResponse.DailyCount(LocalDate.of(2026, 12, 11), 2),
                new SavedPlaceStatisticsResponse.DailyCount(LocalDate.of(2026, 12, 12), 1));
    }

    private static SavedPlace saved(
            String clientHash, String placeName, SavedPlaceCategory category, String shareId, String savedAt) {
        return SavedPlace.create(clientHash, placeName, category, shareId, "ko", Instant.parse(savedAt));
    }
}
}
