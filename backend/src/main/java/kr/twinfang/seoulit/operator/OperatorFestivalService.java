package kr.twinfang.seoulit.operator;

import java.util.List;
import java.util.Optional;
import java.util.Set;
import kr.twinfang.seoulit.common.ErrorCode;
import kr.twinfang.seoulit.common.SeoulitException;
import kr.twinfang.seoulit.operator.OperatorDataTypes.FestivalPage;
import kr.twinfang.seoulit.operator.OperatorDataTypes.SurveyArea;
import kr.twinfang.seoulit.operator.OperatorDataTypes.VisitRates;
import kr.twinfang.seoulit.operator.OperatorResponses.FestivalResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

/**
 * 축제·행사 조회: 지역 선택(실태조사 지역 좌표) > 데이터 서버 목록을 그대로 전달 (저장·캐시·트랜잭션 없음)
 * 위치 없는 전체 조회를 데이터 서버가 못 하면 requiresArea, 도구가 없거나 실패하면 사용 불가
 */
@Service
@RequiredArgsConstructor
public class OperatorFestivalService {

    // 데이터 서버 find_festivals의 출처 값
    static final Set<String> ALLOWED_SOURCES = Set.of("visitSeoul", "seoulCulturalEvent");
    private static final String STATUS_UNAVAILABLE = "unavailable";

    private final OperatorDataClient operatorDataClient;

    public FestivalResponse findFestivals(String areaName, String source, int page) {
        // 입력 검증 (출처 허용 목록, 쪽 번호)
        if (page < 1) {
            throw new SeoulitException(ErrorCode.INVALID_INPUT, "page must be 1 or more.");
        }
        String requestedSource = source == null || source.isBlank() ? null : source;
        if (requestedSource != null && !ALLOWED_SOURCES.contains(requestedSource)) {
            throw new SeoulitException(ErrorCode.INVALID_INPUT, "source must be visitSeoul or seoulCulturalEvent.");
        }

        List<SurveyArea> areas = operatorDataClient.fetchVisitRates().map(VisitRates::places).orElse(List.of());
        List<String> areaNames = areas.stream().map(SurveyArea::name).toList();
        if (areaName == null || areaName.isBlank()) {
            return findWithoutArea(areaNames, requestedSource, page);
        }
        // 지역 목록을 못 받았으면 좌표를 알 수 없어 사용 불가
        if (areas.isEmpty()) {
            return toResponse(Optional.empty(), areaNames, page);
        }
        SurveyArea area = areas.stream()
                .filter(candidate -> candidate.name().equals(areaName))
                .findFirst()
                .orElseThrow(() -> new SeoulitException(ErrorCode.INVALID_INPUT, "areaName is not in the area list."));
        return toResponse(
                operatorDataClient.findFestivals(area.latitude(), area.longitude(), requestedSource, page),
                areaNames, page);
    }

    // 위치 없이 조회: 데이터 서버가 답하지 않으면 지역을 고르게 함 (고를 지역도 없으면 사용 불가)
    private FestivalResponse findWithoutArea(List<String> areaNames, String source, int page) {
        Optional<FestivalPage> festivalPage = operatorDataClient.findFestivals(null, null, source, page);
        if (festivalPage.isEmpty() && !areaNames.isEmpty()) {
            return new FestivalResponse(true, true, areaNames, page, false, null, List.of());
        }
        return toResponse(festivalPage, areaNames, page);
    }

    private FestivalResponse toResponse(Optional<FestivalPage> festivalPage, List<String> areaNames, int page) {
        if (festivalPage.isEmpty() || STATUS_UNAVAILABLE.equals(festivalPage.get().status())) {
            return new FestivalResponse(false, false, areaNames, page, false, null, List.of());
        }
        FestivalPage answer = festivalPage.get();
        return new FestivalResponse(
                true, false, areaNames, answer.page(), answer.hasNext(), answer.totalCount(), answer.festivals());
    }
}
