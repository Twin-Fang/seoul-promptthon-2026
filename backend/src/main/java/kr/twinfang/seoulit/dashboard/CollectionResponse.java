package kr.twinfang.seoulit.dashboard;

import java.util.Map;
import kr.twinfang.seoulit.dashboard.WeeklyReportResponse.CollectionFunnel;

/**
 * 수집 실행 결과: 대상 수, 새로 분석한 수, 실패 수, 이미 처리돼 건너뛴 수, 소요 시간
 * YouTube 수집만: foundVideoCountsByQuery(검색어 > 그 검색어로 찾은 대상 영상 수), searchCallCount(검색 호출 수),
 * isQuotaExceeded(할당량 소진으로 검색을 중간에 멈췄으면 true). 샘플 수집은 빈 맵·0·false
 * collectionFunnel: 이번 실행에서 새로 분석한 영상만의 측정값, analyzedVideoCountsByLanguage: 그 영상들의 언어별 수
 */
public record CollectionResponse(
        int requestedVideoCount,
        int analyzedVideoCount,
        int failedVideoCount,
        int skippedVideoCount,
        long elapsedMilliseconds,
        Map<String, Integer> foundVideoCountsByQuery,
        int searchCallCount,
        boolean isQuotaExceeded,
        CollectionFunnel collectionFunnel,
        Map<String, Integer> analyzedVideoCountsByLanguage) {
}
