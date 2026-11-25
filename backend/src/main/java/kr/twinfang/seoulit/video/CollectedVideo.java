package kr.twinfang.seoulit.video;

import java.time.Instant;

/**
 * S1 수집 결과: 영상 메타데이터와 추출에 넘길 텍스트
 * hasFullMetadata: YouTube 키로 설명란까지 가져왔으면 true
 */
public record CollectedVideo(
        VideoPlatform platform,
        String externalVideoId,
        String url,
        String title,
        String channelTitle,
        String thumbnailUrl,
        String contentLanguage,
        Long viewCount,
        Long likeCount,
        Long commentCount,
        Instant publishedAt,
        boolean hasFullMetadata,
        String videoText) {
}
