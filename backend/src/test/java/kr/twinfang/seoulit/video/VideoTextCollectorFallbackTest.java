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
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;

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

    
    @Nested
    class VideoUrlParserTest {

    private static final String VIDEO_ID = "jNQXAC9IVRw";

    private final VideoUrlParser videoUrlParser = new VideoUrlParser();

    @ParameterizedTest
    @ValueSource(strings = {
        "https://www.youtube.com/watch?v=jNQXAC9IVRw",
        "https://youtube.com/watch?feature=share&v=jNQXAC9IVRw&t=10s",
        "https://m.youtube.com/watch?v=jNQXAC9IVRw",
        "https://youtu.be/jNQXAC9IVRw?si=abc",
        "https://www.youtube.com/shorts/jNQXAC9IVRw",
        "https://www.youtube.com/shorts/jNQXAC9IVRw?feature=share",
        "https://www.youtube.com/embed/jNQXAC9IVRw",
        "https://www.youtube.com/live/jNQXAC9IVRw",
        "  https://www.youtube.com/watch?v=jNQXAC9IVRw  "
    })
    void parsesVideoIdFromSupportedYouTubeUrls(String url) {
        assertThat(videoUrlParser.parseVideoId(url)).contains(VIDEO_ID);
    }

    @ParameterizedTest
    @ValueSource(strings = {
        "",
        "not a url",
        "https://www.instagram.com/reel/Cabc123/",
        "https://evil.example.com/watch?v=jNQXAC9IVRw",
        "https://www.youtube.com.evil.example/watch?v=jNQXAC9IVRw",
        "https://www.youtube.com/watch?v=short",
        "https://www.youtube.com/channel/UC1234567890",
        "javascript:alert(1)",
        "ftp://www.youtube.com/watch?v=jNQXAC9IVRw"
    })
    void returnsEmptyForUnsupportedUrls(String url) {
        assertThat(videoUrlParser.parseVideoId(url)).isEmpty();
    }

    @Test
    void returnsEmptyForNullUrl() {
        assertThat(videoUrlParser.parseVideoId(null)).isEmpty();
    }

    @Test
    void buildsCanonicalUrlWithoutTrackingParameters() {
        assertThat(videoUrlParser.buildCanonicalUrl("https://youtu.be/jNQXAC9IVRw?si=abc", VIDEO_ID))
                .isEqualTo("https://www.youtube.com/watch?v=jNQXAC9IVRw");
        assertThat(videoUrlParser.buildCanonicalUrl("https://www.youtube.com/shorts/jNQXAC9IVRw?feature=share", VIDEO_ID))
                .isEqualTo("https://www.youtube.com/shorts/jNQXAC9IVRw");
    }

    @Test
    void rejectsInvalidVideoIdWhenBuildingUrls() {
        assertThatThrownBy(() -> videoUrlParser.buildThumbnailUrl("../etc/passwd"))
                .isInstanceOf(IllegalArgumentException.class);
    }
}
}
