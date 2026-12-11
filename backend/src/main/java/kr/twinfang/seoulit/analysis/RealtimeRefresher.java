package kr.twinfang.seoulit.analysis;

import java.util.List;
import kr.twinfang.seoulit.calllog.CallTrace;
import kr.twinfang.seoulit.citydata.RealtimeAreaResult;
import kr.twinfang.seoulit.citydata.RealtimeAreaService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

/**
 * 저장 결과의 실시간 값(혼잡) 새로 붙이기: 저장 시점 값을 다시 보여주지 않음
 */
@Component
@RequiredArgsConstructor
public class RealtimeRefresher {

    private final RealtimeAreaService realtimeAreaService;
    private final AnalysisResultStore analysisResultStore;

    public AnalysisResponse refresh(AnalysisResponse savedResponse) {
        CallTrace callTrace = new CallTrace();
        List<AnalysisResponse.PlaceCard> refreshedPlaces = savedResponse.places().stream()
                .map(placeCard -> refreshPlace(placeCard, callTrace))
                .toList();
        saveExternalCalls(callTrace);
        return savedResponse.withPlaces(refreshedPlaces);
    }

    // 공식 장소만 혼잡 정보가 있음
    private AnalysisResponse.PlaceCard refreshPlace(AnalysisResponse.PlaceCard placeCard, CallTrace callTrace) {
        if (placeCard.official() == null) {
            return placeCard;
        }
        RealtimeAreaResult result = realtimeAreaService.findRealtimeArea(
                placeCard.official().latitude(), placeCard.official().longitude(), callTrace);
        return placeCard.withRealtime(result.realtime(), result.unavailableReason());
    }

    // 실제 외부 호출만 기록 (조회마다 생기는 예시 값 대체 기록은 통계에 넣지 않음)
    private void saveExternalCalls(CallTrace callTrace) {
        CallTrace externalCallTrace = new CallTrace();
        callTrace.findAll().stream()
                .filter(callRecord -> !callRecord.isFallback())
                .forEach(externalCallTrace::add);
        if (!externalCallTrace.findAll().isEmpty()) {
            analysisResultStore.saveCallsWithoutAnalysis(externalCallTrace);
        }
    }
}
