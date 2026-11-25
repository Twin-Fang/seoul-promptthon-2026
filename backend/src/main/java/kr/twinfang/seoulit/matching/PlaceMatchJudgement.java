package kr.twinfang.seoulit.matching;

import com.fasterxml.jackson.annotation.JsonPropertyDescription;

/**
 * S4 판정 1건: 장소 번호와 고른 후보 ID (없으면 NOT_FOUND)
 */
public record PlaceMatchJudgement(
        @JsonPropertyDescription("placeIndex copied from the request") int placeIndex,
        @JsonPropertyDescription("candidateId copied from that place's candidates, or NOT_FOUND")
                String candidateId) {
}
