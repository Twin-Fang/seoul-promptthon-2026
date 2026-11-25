package kr.twinfang.seoulit.citydata;

/**
 * 실시간 정보가 없는 이유: NOT_MATCHED 대조 실패, OUT_OF_COVERAGE 1km 밖,
 * KEY_NOT_CONFIGURED 키 없음, FETCH_FAILED 호출 실패
 */
public enum RealtimeUnavailableReason {
    NOT_MATCHED,
    OUT_OF_COVERAGE,
    KEY_NOT_CONFIGURED,
    FETCH_FAILED
}
