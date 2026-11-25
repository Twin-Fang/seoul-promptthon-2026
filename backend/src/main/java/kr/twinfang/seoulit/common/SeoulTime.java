package kr.twinfang.seoulit.common;

import java.time.DayOfWeek;
import java.time.Instant;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.time.ZoneId;
import java.time.temporal.ChronoUnit;
import java.time.temporal.TemporalAdjusters;

/**
 * 서울 시간 계산: 응답용 시각 변환(+09:00), 주간 범위
 */
public final class SeoulTime {

    public static final ZoneId ZONE_ID = ZoneId.of("Asia/Seoul");

    private SeoulTime() {
    }

    /**
     * 저장 시각(Instant) > 응답 시각(초 단위, +09:00), null이면 null
     */
    public static OffsetDateTime toOffsetDateTime(Instant instant) {
        if (instant == null) {
            return null;
        }
        return instant.truncatedTo(ChronoUnit.SECONDS).atZone(ZONE_ID).toOffsetDateTime();
    }

    public static LocalDate findCurrentWeekStart() {
        return findWeekStart(LocalDate.now(ZONE_ID));
    }

    /**
     * 임의 날짜 > 그 주 월요일
     */
    public static LocalDate findWeekStart(LocalDate date) {
        return date.with(TemporalAdjusters.previousOrSame(DayOfWeek.MONDAY));
    }

    /**
     * 날짜 > 서울 기준 그날 00:00의 Instant
     */
    public static Instant toStartOfDayInstant(LocalDate date) {
        return date.atStartOfDay(ZONE_ID).toInstant();
    }
}
