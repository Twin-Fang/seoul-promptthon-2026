package kr.twinfang.seoulit.visitseoul;

/**
 * match_place 후보 1건 (S4 판정 후보)
 */
public record OfficialCandidate(
        String contentId,
        String language,
        String categoryGroup,
        String title,
        String summary,
        String address,
        Double latitude,
        Double longitude) {
}
