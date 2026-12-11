package kr.twinfang.seoulit.operator;

import java.util.List;
import kr.twinfang.seoulit.operator.OperatorDataTypes.UpdatePage;
import kr.twinfang.seoulit.operator.OperatorResponses.UpdateResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

/**
 * 비짓서울 새 소식 조회: 데이터 서버의 목록을 그대로 전달 (저장·캐시 없음, 트랜잭션 없음)
 * 데이터 서버에 도구가 없거나 실패하면 사용 불가와 빈 목록
 */
@Service
@RequiredArgsConstructor
public class OperatorUpdateService {

    static final int PAGE_SIZE = 20;

    private final OperatorDataClient operatorDataClient;

    public UpdateResponse findUpdates(int page) {
        return operatorDataClient.listVisitSeoulUpdates(page, PAGE_SIZE)
                .map(this::toAvailableResponse)
                .orElseGet(() -> new UpdateResponse(false, page, PAGE_SIZE, false, 0, List.of()));
    }

    private UpdateResponse toAvailableResponse(UpdatePage updatePage) {
        return new UpdateResponse(
                true, updatePage.page(), updatePage.pageSize(), updatePage.hasNext(), updatePage.totalCount(),
                updatePage.updates());
    }
}
