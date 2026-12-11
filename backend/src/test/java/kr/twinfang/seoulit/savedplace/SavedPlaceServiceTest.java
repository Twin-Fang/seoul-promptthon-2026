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

import java.util.Optional;
import kr.twinfang.seoulit.analysis.AnalysisRepository;
import kr.twinfang.seoulit.common.SeoulitException;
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

    private void assertRejected(SavedPlaceRequest request) {
        assertThatThrownBy(() -> savedPlaceService.apply(request)).isInstanceOf(SeoulitException.class);
    }

    private static SavedPlaceRequest request(String placeName, String category, String shareId, Boolean isSaved) {
        return new SavedPlaceRequest(CLIENT_TOKEN, placeName, category, shareId, "ko", isSaved);
    }
}
