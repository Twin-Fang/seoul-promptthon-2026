package kr.twinfang.seoulit.common;

import java.time.Clock;
import java.time.LocalDate;

/**
 * 외부 호출 하루 상한: 한국 시간 날짜가 바뀌면 0부터, 상한을 넘으면 호출하지 않음
 * 카운터는 메모리에만 있음 (서버 재시작 시 초기화, 서버 1대 기준)
 */
public class DailyCallLimiter {

    private final Clock clock;
    private final int maximumCallsPerDay;
    private LocalDate countedDate;
    private int usedCallCount;

    public DailyCallLimiter(Clock clock, int maximumCallsPerDay) {
        this.clock = clock;
        this.maximumCallsPerDay = maximumCallsPerDay;
    }

    /**
     * 호출 1건 허용 여부 (허용이면 1건 사용으로 기록, 동시 요청에서도 상한을 넘지 않음)
     */
    public synchronized boolean tryAcquire() {
        LocalDate today = LocalDate.now(clock.withZone(SeoulTime.ZONE_ID));
        // 날짜 변경: 카운터 초기화
        if (!today.equals(countedDate)) {
            countedDate = today;
            usedCallCount = 0;
        }
        if (usedCallCount >= maximumCallsPerDay) {
            return false;
        }
        usedCallCount++;
        return true;
    }
}
