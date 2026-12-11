package kr.twinfang.seoulit.citydata;

import org.springframework.stereotype.Component;

/**
 * 도시데이터 호출 방식 (DEV-SPEC 11.5): 키·지역 > 서울시 직접 호출 또는 데이터 서버
 * 공개 샘플 키는 어느 지역을 물어도 "광화문·덕수궁"만 돌려주므로 그 지역에만 사용
 */
@Component
public class RealtimeSourceDecider {

    public static final String SAMPLE_KEY_AREA_NAME = "광화문·덕수궁";

    /**
     * 첫 시도 방식: LIVE_WITH_KEY 설정 키로 호출, LIVE_WITH_SAMPLE_KEY 샘플 키로 호출, DATA_SERVER 데이터 서버
     */
    public RealtimeFetchPlan decideFetchPlan(boolean isKeyConfigured, String areaName) {
        if (isKeyConfigured) {
            return RealtimeFetchPlan.LIVE_WITH_KEY;
        }
        return SAMPLE_KEY_AREA_NAME.equals(areaName)
                ? RealtimeFetchPlan.LIVE_WITH_SAMPLE_KEY
                : RealtimeFetchPlan.DATA_SERVER;
    }

    public enum RealtimeFetchPlan {
        LIVE_WITH_KEY,
        LIVE_WITH_SAMPLE_KEY,
        DATA_SERVER
    }
}
