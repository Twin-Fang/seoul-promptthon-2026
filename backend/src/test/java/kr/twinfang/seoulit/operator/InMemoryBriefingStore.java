package kr.twinfang.seoulit.operator;

import java.util.Optional;
import kr.twinfang.seoulit.operator.OperatorResponses.BriefingResponse;

/**
 * 테스트용 브리핑 저장소: 마지막 저장 1건만 기억
 */
class InMemoryBriefingStore implements BriefingStore {

    private volatile StoredBriefing latest;

    @Override
    public Optional<StoredBriefing> findLatest() {
        return Optional.ofNullable(latest);
    }

    @Override
    public void save(String digestHash, BriefingResponse response) {
        latest = new StoredBriefing(digestHash, response);
    }
}
