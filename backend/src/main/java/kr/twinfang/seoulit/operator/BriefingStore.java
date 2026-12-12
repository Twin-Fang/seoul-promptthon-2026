package kr.twinfang.seoulit.operator;

import java.util.Optional;
import kr.twinfang.seoulit.operator.OperatorResponses.BriefingResponse;

/**
 * 브리핑 저장소: digest 해시 > 성공한 브리핑 (최신 몇 건만 보관)
 */
public interface BriefingStore {

    /**
     * 저장된 브리핑 1건: 만든 digest 해시와 응답
     */
    record StoredBriefing(String digestHash, BriefingResponse response) {
    }

    Optional<StoredBriefing> findLatest();

    void save(String digestHash, BriefingResponse response);
}
