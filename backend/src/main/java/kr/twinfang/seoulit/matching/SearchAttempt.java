package kr.twinfang.seoulit.matching;

/**
 * search_contents 시도 1회의 조건 (keyword·region은 없으면 null)
 */
public record SearchAttempt(String categoryGroup, String keyword, String region, String language) {
}
