package kr.twinfang.seoulit.savedplace;

/**
 * 내 하트의 출처 조회 요청
 * clientToken: 브라우저가 만든 무작위 값 (URL 이 아니라 본문으로만 받음)
 */
public record SavedPlaceOriginsRequest(String clientToken) {
}
