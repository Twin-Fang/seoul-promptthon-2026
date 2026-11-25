package kr.twinfang.seoulit.citydata;

/**
 * S6 결과 1건: 실시간 정보 또는 없는 이유 (둘 중 하나만 값이 있음)
 */
public record RealtimeAreaResult(RealtimeAreaInfo realtime, RealtimeUnavailableReason unavailableReason) {

    public static RealtimeAreaResult createAvailable(RealtimeAreaInfo realtimeAreaInfo) {
        return new RealtimeAreaResult(realtimeAreaInfo, null);
    }

    public static RealtimeAreaResult createUnavailable(RealtimeUnavailableReason unavailableReason) {
        return new RealtimeAreaResult(null, unavailableReason);
    }
}
