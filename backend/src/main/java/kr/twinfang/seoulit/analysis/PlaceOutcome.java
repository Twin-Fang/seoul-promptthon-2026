package kr.twinfang.seoulit.analysis;

import kr.twinfang.seoulit.citydata.RealtimeAreaResult;
import kr.twinfang.seoulit.extraction.ExtractedPlace;
import kr.twinfang.seoulit.visitseoul.ResolvedOfficialPlace;

/**
 * 장소 1건의 엔진 결과: 추출값, 공식 정보(미확인이면 null), 실시간 정보
 */
public record PlaceOutcome(
        ExtractedPlace extractedPlace, ResolvedOfficialPlace resolvedOfficialPlace, RealtimeAreaResult realtimeResult) {

    public boolean isMatched() {
        return resolvedOfficialPlace != null;
    }
}
