package kr.twinfang.seoulit.video;

/**
 * oEmbed 결과: 제목, 채널명, 썸네일 (키 없이 얻는 최소 정보)
 */
public record YouTubeOEmbedMetadata(String title, String channelTitle, String thumbnailUrl) {
}
