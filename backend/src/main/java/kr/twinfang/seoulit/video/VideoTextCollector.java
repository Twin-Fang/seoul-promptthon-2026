package kr.twinfang.seoulit.video;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.HexFormat;
import java.util.Optional;
import java.util.StringJoiner;
import kr.twinfang.seoulit.calllog.CallTrace;
import kr.twinfang.seoulit.common.ErrorCode;
import kr.twinfang.seoulit.common.SeoulitException;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

/**
 * S1 영상 텍스트 수집: 링크 해석 > YouTube 메타데이터(키 있으면 videos.list, 없으면 oEmbed) > 캡션 이어 붙이기
 * 캡션만 있으면 INSTAGRAM_CAPTION 영상으로 취급
 */
@Service
@RequiredArgsConstructor
public class VideoTextCollector {

    // 캡션 영상의 외부 ID: caption-{캡션 SHA-256 앞 16자}
    private static final String CAPTION_VIDEO_ID_PREFIX = "caption-";
    private static final int CAPTION_HASH_LENGTH = 16;
    private static final String MESSAGE_INPUT_REQUIRED = "Enter a YouTube link or paste the caption.";
    private static final String MESSAGE_UNSUPPORTED_LINK =
            "Only YouTube links can be read automatically. Paste the caption instead.";
    private static final String MESSAGE_VIDEO_UNREADABLE =
            "Could not read this video. Check the link or paste the caption.";

    private final VideoUrlParser videoUrlParser;
    private final YouTubeClient youTubeClient;

    /**
     * 수집 1건: 입력 검증 > 영상 메타데이터 > 추출용 텍스트 조립
     */
    public CollectedVideo collect(VideoCollectRequest collectRequest, CallTrace callTrace) {
        if (collectRequest.presetVideo() != null) {
            return collectRequest.presetVideo();
        }
        String url = normalizeBlankToNull(collectRequest.url());
        String captionText = normalizeBlankToNull(collectRequest.captionText());
        if (url == null && captionText == null) {
            throw new SeoulitException(ErrorCode.INVALID_INPUT, MESSAGE_INPUT_REQUIRED);
        }
        Optional<String> videoId = videoUrlParser.parseVideoId(url);
        if (videoId.isPresent()) {
            return collectYouTubeVideo(url, videoId.get(), captionText, callTrace);
        }
        if (captionText == null) {
            throw new SeoulitException(ErrorCode.INVALID_INPUT, MESSAGE_UNSUPPORTED_LINK);
        }
        return buildCaptionOnlyVideo(captionText);
    }

    private CollectedVideo collectYouTubeVideo(String url, String videoId, String captionText, CallTrace callTrace) {
        String canonicalUrl = videoUrlParser.buildCanonicalUrl(url, videoId);
        Optional<CollectedVideo> fullMetadataVideo = youTubeClient.isConfigured()
                ? youTubeClient.fetchVideoMetadata(videoId, callTrace)
                        .map(metadata -> toCollectedVideo(videoId, canonicalUrl, metadata, captionText))
                : Optional.empty();
        if (fullMetadataVideo.isPresent()) {
            return fullMetadataVideo.get();
        }
        Optional<YouTubeOEmbedMetadata> oEmbedMetadata = youTubeClient.fetchOEmbedMetadata(canonicalUrl, callTrace);
        if (oEmbedMetadata.isEmpty() && captionText == null) {
            throw new SeoulitException(ErrorCode.INVALID_INPUT, MESSAGE_VIDEO_UNREADABLE);
        }
        return toCollectedVideo(videoId, canonicalUrl, oEmbedMetadata.orElse(null), captionText);
    }

    private CollectedVideo toCollectedVideo(
            String videoId, String canonicalUrl, YouTubeVideoMetadata metadata, String captionText) {
        String thumbnailUrl =
                metadata.thumbnailUrl() != null ? metadata.thumbnailUrl() : videoUrlParser.buildThumbnailUrl(videoId);
        StringJoiner videoText = new StringJoiner("\n");
        appendLabeledLine(videoText, "Title", metadata.title());
        appendLabeledLine(videoText, "Channel", metadata.channelTitle());
        appendLabeledLine(videoText, "Description", metadata.description());
        appendLabeledLine(videoText, "Tags", String.join(", ", metadata.tags()));
        appendLabeledLine(videoText, "Caption", captionText);
        return new CollectedVideo(
                VideoPlatform.YOUTUBE, videoId, canonicalUrl, metadata.title(), metadata.channelTitle(), thumbnailUrl,
                metadata.language(), metadata.viewCount(), metadata.likeCount(), metadata.commentCount(),
                metadata.publishedAt(), true, videoText.toString());
    }

    // oEmbed 결과가 없어도(null) 캡션만으로 진행
    private CollectedVideo toCollectedVideo(
            String videoId, String canonicalUrl, YouTubeOEmbedMetadata oEmbedMetadata, String captionText) {
        String title = oEmbedMetadata == null ? null : oEmbedMetadata.title();
        String channelTitle = oEmbedMetadata == null ? null : oEmbedMetadata.channelTitle();
        StringJoiner videoText = new StringJoiner("\n");
        appendLabeledLine(videoText, "Title", title);
        appendLabeledLine(videoText, "Channel", channelTitle);
        appendLabeledLine(videoText, "Caption", captionText);
        return new CollectedVideo(
                VideoPlatform.YOUTUBE, videoId, canonicalUrl, title, channelTitle,
                videoUrlParser.buildThumbnailUrl(videoId), null, null, null, null, null, false, videoText.toString());
    }

    private CollectedVideo buildCaptionOnlyVideo(String captionText) {
        StringJoiner videoText = new StringJoiner("\n");
        appendLabeledLine(videoText, "Caption", captionText);
        return new CollectedVideo(
                VideoPlatform.INSTAGRAM_CAPTION, buildCaptionVideoId(captionText), null, null, null,
                null, null, null, null, null, null, false, videoText.toString());
    }

    private void appendLabeledLine(StringJoiner videoText, String label, String content) {
        if (content != null && !content.isBlank()) {
            videoText.add(label + ": " + content);
        }
    }

    /**
     * 본문 > caption-{해시} (앞뒤·연속 공백 차이는 같은 본문으로 봄)
     */
    public static String buildCaptionVideoId(String captionText) {
        return CAPTION_VIDEO_ID_PREFIX + hashCaption(captionText.strip().replaceAll("\\s+", " "));
    }

    public static boolean isCaptionVideoId(String externalVideoId) {
        return externalVideoId.startsWith(CAPTION_VIDEO_ID_PREFIX);
    }

    private static String hashCaption(String captionText) {
        try {
            byte[] digest = MessageDigest.getInstance("SHA-256").digest(captionText.getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(digest).substring(0, CAPTION_HASH_LENGTH);
        } catch (NoSuchAlgorithmException exception) {
            throw new IllegalStateException("SHA-256 is not available", exception);
        }
    }

    private String normalizeBlankToNull(String text) {
        return text == null || text.isBlank() ? null : text.strip();
    }
}
