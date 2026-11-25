package kr.twinfang.seoulit.analysis;

import java.util.List;
import kr.twinfang.seoulit.matching.PlaceMatchJudgementList;
import kr.twinfang.seoulit.rag.RetrievalMode;

/**
 * S3~S6 결과: 장소별 엔진 결과(추출 순서), 검색 방식, 검증을 통과한 S4 판정 출력(건너뛰었으면 null)
 */
public record PlaceMatchingOutcome(
        List<PlaceOutcome> placeOutcomes, RetrievalMode retrievalMode, PlaceMatchJudgementList judgementOutput) {
}
