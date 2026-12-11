package kr.twinfang.seoulit.savedplace;

/**
 * 내 하트 1건의 출처: 장소 이름 > 하트를 누른 분석 결과의 공유 ID
 */
public record SavedPlaceOriginResponse(String placeName, String shareId) {
}
