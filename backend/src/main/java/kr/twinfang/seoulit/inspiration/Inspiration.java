package kr.twinfang.seoulit.inspiration;

import java.util.List;

/**
 * 홈 추천 1건: 결과 화면 공유 ID, 대표 장소 이름들(요청 언어), 썸네일 주소(없으면 null), 장소 수
 */
public record Inspiration(String shareId, List<String> placeNames, String thumbnailUrl, int placeCount) {
}
