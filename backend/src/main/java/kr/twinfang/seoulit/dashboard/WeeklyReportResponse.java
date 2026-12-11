package kr.twinfang.seoulit.dashboard;

import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.Map;
import kr.twinfang.seoulit.visitseoul.FoundationDataStatus;

/**
 * 주간 리포트 응답 (DEV-SPEC 6.3 + 11.6 + 12.6)
 */
public record WeeklyReportResponse(
        LocalDate weekStart,
        LocalDate weekEnd,
        VideoCounts videoCounts,
        FoundationDataStatus foundationDataStatus,
        String interestScoreFormula,
        List<TopPlace> topPlaces,
        List<MissingPlace> missingFromVisitSeoul,
        List<LanguageGap> languageGaps,
        List<MismatchMarkedPlace> mismatchMarkedPlaces,
        List<TopTheme> topThemes,
        List<TopFood> topFoods,
        ProcessingSummary processingSummary,
        CollectionFunnel collectionFunnel) {

    /**
     * 수집(COLLECTED) 영상 깔때기, 그 주 측정값 (표본 = collectedVideoCount)
     * extractedPlaceCount·matchedPlaceCount: 서로 다른 장소 수 (같은 장소가 여러 영상에 나와도 1)
     */
    public record CollectionFunnel(
            int collectedVideoCount, int videosWithPlaceCount, int extractedPlaceCount, int matchedPlaceCount) {
    }

    /**
     * 테마 1행: 그 테마가 나온 영상 수
     */
    public record TopTheme(String theme, int videoCount) {
    }

    /**
     * 음식 1행: 그 음식이 나온 영상 수
     */
    public record TopFood(String name, int videoCount) {
    }

    /**
     * 처리 요약: 분석 수, 평균 소요 시간, 토큰 합, 추정 비용(토큰 × 설정 단가), 수작업 절감 추정
     * manualMinutesPerVideoAssumption: 영상 1개를 사람이 보고 옮겨 적는 시간 가정값(분), 측정값 아님
     */
    public record ProcessingSummary(
            int analyzedVideoCount,
            double averageSecondsPerVideo,
            long inputTokens,
            long outputTokens,
            double estimatedCostUsd,
            double estimatedCostUsdPerVideo,
            int manualMinutesPerVideoAssumption,
            long estimatedManualMinutesSaved) {
    }

    /**
     * 주간 영상 수: 전체, 유입 경로별(수집·샘플·여행자 제출), 언어별
     */
    public record VideoCounts(int total, int collected, int sample, int submitted, Map<String, Integer> byLanguage) {
    }

    /**
     * 관심 장소 순위 1행
     */
    public record TopPlace(
            int rank,
            String placeKey,
            String displayName,
            String category,
            double interestScore,
            int videoCount,
            int submittedCount,
            Map<String, Double> languageShare,
            boolean isInVisitSeoul,
            List<String> missingLanguages,
            List<EvidenceVideo> evidenceVideos) {
    }

    /**
     * 근거 영상 1건 (source: SUBMITTED, COLLECTED, SAMPLE)
     * isMarkedMismatch: 오매칭 표시된 건이면 true (점수·영상 수에서 제외, 목록에는 남겨 해제 가능)
     * isMatchedInVideo: 이 영상의 언급이 자동 대조됐으면 true (false: 이름이 같아 이 곳으로 합쳐진 미대조 언급)
     * analyzedAt: 이 근거를 만든 분석 시각
     */
    public record EvidenceVideo(
            Long placeMentionId,
            String videoTitle,
            String videoUrl,
            String channelTitle,
            String evidence,
            String source,
            Long viewCount,
            Long likeCount,
            Long commentCount,
            boolean isMarkedMismatch,
            boolean isMatchedInVideo,
            OffsetDateTime analyzedAt) {
    }

    /**
     * 근거 영상이 모두 오매칭 표시되어 순위에서 빠진 곳 1행
     */
    public record MismatchMarkedPlace(String placeKey, String displayName, List<EvidenceVideo> evidenceVideos) {
    }

    /**
     * 자동 대조에서 찾지 못한 곳 1행
     */
    public record MissingPlace(String placeKey, String displayName, double interestScore, int videoCount) {
    }

    /**
     * 관심이 높은데 언어판이 빈 곳 1행
     */
    public record LanguageGap(
            String placeKey, String displayName, double interestScore, List<String> missingLanguages) {
    }
}
