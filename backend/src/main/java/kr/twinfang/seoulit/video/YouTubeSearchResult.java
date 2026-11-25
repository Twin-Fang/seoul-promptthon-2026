package kr.twinfang.seoulit.video;

import java.util.List;

/**
 * search.list 1회 결과 (isQuotaExceeded: 일일 할당량 소진 응답이면 true, 이때 videoIds는 빈 목록)
 */
public record YouTubeSearchResult(List<String> videoIds, boolean isQuotaExceeded) {
}
