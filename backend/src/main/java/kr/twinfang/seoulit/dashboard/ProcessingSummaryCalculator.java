package kr.twinfang.seoulit.dashboard;

import kr.twinfang.seoulit.config.SeoulitExpansionProperties;
import kr.twinfang.seoulit.dashboard.WeeklyReportResponse.ProcessingSummary;
import org.springframework.stereotype.Component;

/**
 * 처리 요약 계산 (DEV-SPEC 11.6): 비용 = 토큰 수 × 설정 단가, 수작업 절감 = 분석 수 × 가정값(분)
 * 수작업 시간은 측정값이 아니라 가정값 (화면에 가정임을 표시)
 */
@Component
public class ProcessingSummaryCalculator {

    private static final double TOKENS_PER_MILLION = 1_000_000.0;
    private static final double MILLISECONDS_PER_SECOND = 1000.0;
    // 초: 소수 첫째 자리, 총비용: 둘째 자리, 영상당 비용: 셋째 자리
    private static final double SECONDS_ROUNDING_FACTOR = 10.0;
    private static final double COST_ROUNDING_FACTOR = 100.0;
    private static final double COST_PER_VIDEO_ROUNDING_FACTOR = 1000.0;

    private final SeoulitExpansionProperties.Pricing pricing;

    public ProcessingSummaryCalculator(SeoulitExpansionProperties expansionProperties) {
        this.pricing = expansionProperties.pricing();
    }

    /**
     * 주간 분석 수·총 소요 시간·토큰 합 > 처리 요약 (분석이 없으면 평균·영상당 값은 0)
     */
    public ProcessingSummary calculate(
            int analyzedVideoCount, long totalElapsedMilliseconds, long inputTokens, long outputTokens) {
        double estimatedCostUsd = inputTokens / TOKENS_PER_MILLION * pricing.llmInputUsdPerMillionTokens()
                + outputTokens / TOKENS_PER_MILLION * pricing.llmOutputUsdPerMillionTokens();
        boolean hasAnalysis = analyzedVideoCount > 0;
        return new ProcessingSummary(
                analyzedVideoCount,
                hasAnalysis
                        ? round(totalElapsedMilliseconds / MILLISECONDS_PER_SECOND / analyzedVideoCount,
                                SECONDS_ROUNDING_FACTOR)
                        : 0.0,
                inputTokens,
                outputTokens,
                round(estimatedCostUsd, COST_ROUNDING_FACTOR),
                hasAnalysis ? round(estimatedCostUsd / analyzedVideoCount, COST_PER_VIDEO_ROUNDING_FACTOR) : 0.0,
                pricing.manualMinutesPerVideoAssumption(),
                (long) analyzedVideoCount * pricing.manualMinutesPerVideoAssumption());
    }

    private double round(double value, double roundingFactor) {
        return Math.round(value * roundingFactor) / roundingFactor;
    }
}
