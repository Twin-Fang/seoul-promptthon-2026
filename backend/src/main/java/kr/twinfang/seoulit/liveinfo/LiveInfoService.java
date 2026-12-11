package kr.twinfang.seoulit.liveinfo;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.node.JsonNodeFactory;
import java.util.Optional;
import java.util.function.Function;
import kr.twinfang.seoulit.analysis.AnalysisResultStore;
import kr.twinfang.seoulit.calllog.CallTrace;
import kr.twinfang.seoulit.common.ErrorCode;
import kr.twinfang.seoulit.common.SeoulitException;
import kr.twinfang.seoulit.visitseoul.VisitSeoulMcpClient;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

/**
 * 실시간 정보: 좌표 확인 > 데이터 서버 조회 > 그대로 전달 (응답 본문은 저장하지 않음)
 */
@Service
@RequiredArgsConstructor
public class LiveInfoService {

    private static final String STATUS_FIELD = "status";
    private static final String STATUS_UNAVAILABLE = "unavailable";

    private final VisitSeoulMcpClient visitSeoulMcpClient;
    private final AnalysisResultStore analysisResultStore;

    public JsonNode findCityNow(double latitude, double longitude) {
        return find(latitude, longitude, callTrace -> visitSeoulMcpClient.fetchCityNow(latitude, longitude, callTrace));
    }

    public JsonNode findTransit(double latitude, double longitude) {
        return find(latitude, longitude, callTrace -> visitSeoulMcpClient.fetchTransit(latitude, longitude, callTrace));
    }

    private JsonNode find(double latitude, double longitude, Function<CallTrace, Optional<JsonNode>> request) {
        if (!(Math.abs(latitude) <= 90 && Math.abs(longitude) <= 180)) {
            throw new SeoulitException(ErrorCode.INVALID_INPUT, "latitude or longitude is out of range.");
        }
        CallTrace callTrace = new CallTrace();
        try {
            return request.apply(callTrace)
                    .filter(content -> content.hasNonNull(STATUS_FIELD))
                    .orElseGet(() -> JsonNodeFactory.instance.objectNode().put(STATUS_FIELD, STATUS_UNAVAILABLE));
        } finally {
            // 호출 기록 저장 (성공·실패 공통)
            analysisResultStore.saveCallsWithoutAnalysis(callTrace);
        }
    }
}
