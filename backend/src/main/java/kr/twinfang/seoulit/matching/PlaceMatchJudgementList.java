package kr.twinfang.seoulit.matching;

import java.util.List;

/**
 * S4 출력 전체 (Claude 구조화 출력 형태)
 */
public record PlaceMatchJudgementList(List<PlaceMatchJudgement> judgements) {
}
