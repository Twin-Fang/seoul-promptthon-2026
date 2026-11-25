package kr.twinfang.seoulit.dashboard;

/**
 * 시연용 예시 영상 1건 (sample/sample-videos.json, 가상의 채널·지표)
 */
public record SampleVideo(
        String sampleId,
        String language,
        String channelTitle,
        String title,
        String caption,
        long viewCount,
        long likeCount,
        long commentCount) {
}
