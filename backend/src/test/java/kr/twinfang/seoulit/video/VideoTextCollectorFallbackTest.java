package kr.twinfang.seoulit.video;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import java.util.Optional;
import kr.twinfang.seoulit.calllog.CallTrace;
import kr.twinfang.seoulit.common.ErrorCode;
import kr.twinfang.seoulit.common.SeoulitException;
import org.junit.jupiter.api.Test;

class VideoTextCollectorFallbackTest {

    private static final String SHORTS_URL = "https://www.youtube.com/shorts/abc123DEF45";

    private final YouTubeClient youTubeClient = mock(YouTubeClient.class);
    private final VideoTextCollector videoTextCollector = new VideoTextCollector(new VideoUrlParser(), youTubeClient);

    // YouTube API 오류·할당량 초과(빈 결과) > oEmbed로 대체
    @Test
    void usesOEmbedWhenDataApiFails() {
        when(youTubeClient.isConfigured()).thenReturn(true);
        when(youTubeClient.fetchVideoMetadata(any(), any())).thenReturn(Optional.empty());
        when(youTubeClient.fetchOEmbedMetadata(any(), any()))
                .thenReturn(Optional.of(new YouTubeOEmbedMetadata("Seoul cafes", "seoul.vibes", null)));

        CollectedVideo collectedVideo = videoTextCollector.collect(
                VideoCollectRequest.createForSubmission(SHORTS_URL, null), new CallTrace());

        assertThat(collectedVideo.hasFullMetadata()).isFalse();
        assertThat(collectedVideo.videoText()).contains("Title: Seoul cafes");
        assertThat(collectedVideo.thumbnailUrl()).contains("abc123DEF45");
    }

    // oEmbed도 실패 > 붙여 넣은 캡션만으로 진행
    @Test
    void continuesWithPastedCaptionWhenOEmbedAlsoFails() {
        when(youTubeClient.isConfigured()).thenReturn(true);
        when(youTubeClient.fetchVideoMetadata(any(), any())).thenReturn(Optional.empty());
        when(youTubeClient.fetchOEmbedMetadata(any(), any())).thenReturn(Optional.empty());

        CollectedVideo collectedVideo = videoTextCollector.collect(
                VideoCollectRequest.createForSubmission(SHORTS_URL, "Egg tarts at Gamkkotdang"), new CallTrace());

        assertThat(collectedVideo.videoText()).isEqualTo("Caption: Egg tarts at Gamkkotdang");
    }

    @Test
    void rejectsWithHelpfulMessageWhenNoTextCanBeRead() {
        when(youTubeClient.isConfigured()).thenReturn(false);
        when(youTubeClient.fetchOEmbedMetadata(any(), any())).thenReturn(Optional.empty());

        assertThatThrownBy(() -> videoTextCollector.collect(
                VideoCollectRequest.createForSubmission(SHORTS_URL, null), new CallTrace()))
                .isInstanceOfSatisfying(SeoulitException.class, exception -> {
                    assertThat(exception.getErrorCode()).isEqualTo(ErrorCode.INVALID_INPUT);
                    assertThat(exception.getMessage()).contains("paste the caption");
                });
    }
}
