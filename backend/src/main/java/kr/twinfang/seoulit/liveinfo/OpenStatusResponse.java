package kr.twinfang.seoulit.liveinfo;

/**
 * 영업 상태 응답: openStatus가 null이면 "모름" (영업 종료 아님)
 */
public record OpenStatusResponse(OpenStatus openStatus) {

    // state: open, break, closed / 시각: "HH:mm" 또는 null
    public record OpenStatus(String state, String opensAt, String closesAt) {
    }
}
