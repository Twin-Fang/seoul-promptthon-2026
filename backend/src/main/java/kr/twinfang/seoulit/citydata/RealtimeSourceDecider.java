package kr.twinfang.seoulit.citydata;

import org.springframework.stereotype.Component;

/**
 * 도시데이터 채움 규칙 (DEV-SPEC 11.5): 키·지역·설정 > 실제 호출 방식 또는 예시 값
 * 공개 샘플 키는 어느 지역을 물어도 "광화문·덕수궁"만 돌려주므로 그 지역에만 사용
 */
@Component
public class RealtimeSourceDecider {

    public static final String SAMPLE_KEY_AREA_NAME = "광화문·덕수궁";

    /**
     * 첫 시도 방식: LIVE_WITH_KEY 설정 키로 호출, LIVE_WITH_SAMPLE_KEY 샘플 키로 호출, DEMO 예시 값, UNAVAILABLE 키 없음
     */
    public RealtimeFetchPlan decideFetchPlan(boolean isKeyConfigured, String areaName, boolean isDemoFillEnabled) {
        if (isKeyConfigured) {
            return RealtimeFetchPlan.LIVE_WITH_KEY;
        }
        if (SAMPLE_KEY_AREA_NAME.equals(areaName)) {
            return RealtimeFetchPlan.LIVE_WITH_SAMPLE_KEY;
        }
        return isDemoFillEnabled ? RealtimeFetchPlan.DEMO : RealtimeFetchPlan.UNAVAILABLE;
    }

    /**
     * 실제 호출이 실패했을 때: 예시 값 채움이 켜져 있으면 DEMO, 아니면 FETCH_FAILED
     */
    public boolean shouldFillDemoAfterLiveFailure(boolean isDemoFillEnabled) {
        return isDemoFillEnabled;
    }

    public enum RealtimeFetchPlan {
        LIVE_WITH_KEY,
        LIVE_WITH_SAMPLE_KEY,
        DEMO,
        UNAVAILABLE
    }
}
