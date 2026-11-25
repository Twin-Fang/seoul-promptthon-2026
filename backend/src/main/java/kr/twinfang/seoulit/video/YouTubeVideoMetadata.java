package kr.twinfang.seoulit.video;

import java.time.Instant;
import java.util.List;

/**
 * videos.list 결과 1건: 제목·설명·태그와 공개 지표
 */
public record YouTubeVideoMetadata(
        String title,
        String description,
        List<String> tags,
        String channelTitle,
        String thumbnailUrl,
        String language,
        Long viewCount,
        Long likeCount,
        Long commentCount,
        Instant publishedAt) {
}
