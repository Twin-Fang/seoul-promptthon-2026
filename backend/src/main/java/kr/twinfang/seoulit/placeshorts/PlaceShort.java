package kr.twinfang.seoulit.placeshorts;

/**
 * 이 장소가 나온 다른 쇼츠 1건: videoUrl은 등장 시점(t=초) 포함, viewCount는 모르면 null
 */
public record PlaceShort(
        String videoId,
        String videoUrl,
        String language,
        String title,
        String channelTitle,
        Long viewCount,
        int appearanceSeconds) {
}
