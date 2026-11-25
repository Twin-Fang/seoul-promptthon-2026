package kr.twinfang.seoulit.analysis;

import java.util.List;
import kr.twinfang.seoulit.citydata.RealtimeAreaInfo;
import kr.twinfang.seoulit.citydata.RealtimeUnavailableReason;
import kr.twinfang.seoulit.visitseoul.OfficialPlaceView;

/**
 * 영상 분석 응답 (DEV-SPEC 6.1)
 */
public record AnalysisResponse(
        Long analysisId,
        AnalysisStatus status,
        VideoSummary video,
        boolean hasSuspiciousInstruction,
        long elapsedMilliseconds,
        List<PlaceCard> places,
        List<PipelineStepSummary> pipelineSteps) {

    /**
     * 영상 요약 (hasFullMetadata: YouTube 키로 설명란까지 가져왔으면 true)
     */
    public record VideoSummary(
            String platform,
            String externalVideoId,
            String url,
            String title,
            String channelTitle,
            String thumbnailUrl,
            boolean hasFullMetadata) {
    }

    /**
     * 장소 카드 1장 (미확인이면 official·realtime은 null)
     */
    public record PlaceCard(
            Long placeMentionId,
            String nameOriginal,
            String displayName,
            String category,
            String evidence,
            String confidence,
            MatchStatus matchStatus,
            OfficialPlaceView official,
            RealtimeAreaInfo realtime,
            RealtimeUnavailableReason realtimeUnavailableReason) {
    }
}
