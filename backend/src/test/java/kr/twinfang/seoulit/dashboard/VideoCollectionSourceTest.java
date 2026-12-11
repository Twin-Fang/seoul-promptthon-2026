package kr.twinfang.seoulit.dashboard;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.mock;

import java.util.concurrent.ExecutorService;
import kr.twinfang.seoulit.analysis.AnalysisService;
import kr.twinfang.seoulit.calllog.CallLogRecorder;
import kr.twinfang.seoulit.common.ErrorCode;
import kr.twinfang.seoulit.common.SeoulitException;
import kr.twinfang.seoulit.config.SeoulitExpansionProperties;
import kr.twinfang.seoulit.video.VideoStore;
import kr.twinfang.seoulit.video.YouTubeClient;
import org.junit.jupiter.api.Test;

// 관리자 수집 출처 검사: YOUTUBE만 허용, 시연용 SAMPLE 등은 400 (INVALID_INPUT)
class VideoCollectionSourceTest {

    private final VideoCollectionService videoCollectionService = new VideoCollectionService(
            mock(AnalysisService.class), mock(VideoStore.class), mock(YouTubeClient.class),
            mock(CallLogRecorder.class), mock(SeoulitExpansionProperties.class, org.mockito.Answers.RETURNS_DEEP_STUBS),
            mock(ExecutorService.class));

    @Test
    void rejectsSampleSourceWithBadRequest() {
        assertThatThrownBy(() -> videoCollectionService.collect("SAMPLE"))
                .isInstanceOfSatisfying(SeoulitException.class, exception -> {
                    assertThat(exception.getErrorCode()).isEqualTo(ErrorCode.INVALID_INPUT);
                    assertThat(exception.getErrorCode().getHttpStatus().value()).isEqualTo(400);
                });
    }

    @Test
    void rejectsEmptySource() {
        assertThatThrownBy(() -> videoCollectionService.collect(null)).isInstanceOf(SeoulitException.class);
    }
}
