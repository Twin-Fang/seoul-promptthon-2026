package kr.twinfang.seoulit.dashboard;

/**
 * 수집 실행 결과: 대상 수, 새로 분석한 수, 실패 수, 이미 처리돼 건너뛴 수, 소요 시간
 */
public record CollectionResponse(
        int requestedVideoCount,
        int analyzedVideoCount,
        int failedVideoCount,
        int skippedVideoCount,
        long elapsedMilliseconds) {
}
