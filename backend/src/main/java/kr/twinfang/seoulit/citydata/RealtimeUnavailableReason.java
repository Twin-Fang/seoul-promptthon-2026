package kr.twinfang.seoulit.citydata;

/**
 * 실시간 정보가 없는 이유: NOT_MATCHED 대조 실패, OUT_OF_COVERAGE 1km 밖,
 * KEY_NOT_CONFIGURED 키 없음(예시 값 채움도 꺼짐), FETCH_FAILED 호출 실패, TIME_BUDGET_EXCEEDED 분석 시간 한도 초과로 생략
 */
public enum RealtimeUnavailableReason {
    NOT_MATCHED,
    OUT_OF_COVERAGE,
    KEY_NOT_CONFIGURED,
    FETCH_FAILED,
    TIME_BUDGET_EXCEEDED
}
