package kr.twinfang.seoulit.analysis;

/**
 * 홈 추천 후보 1건 (분석 1건의 요약 집계, 응답 JSON은 싣지 않음)
 * placeCount: 오매칭 제외 장소 수, officialPlaceCount: 그중 공식 장소로 확인된 수
 */
public record InspirationCandidate(
        Long analysisId,
        String shareId,
        Long videoId,
        String channelTitle,
        String thumbnailUrl,
        Long viewCount,
        long placeCount,
        long officialPlaceCount) {
}
