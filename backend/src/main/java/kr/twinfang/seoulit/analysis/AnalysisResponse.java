package kr.twinfang.seoulit.analysis;

import com.fasterxml.jackson.databind.JsonNode;
import java.time.OffsetDateTime;
import java.util.List;
import kr.twinfang.seoulit.analysis.MapLinkBuilder.MapLinks;
import kr.twinfang.seoulit.citydata.RealtimeAreaInfo;
import kr.twinfang.seoulit.citydata.RealtimeUnavailableReason;
import kr.twinfang.seoulit.extraction.VideoInsight;
import kr.twinfang.seoulit.visitseoul.LocatedPlace;
import kr.twinfang.seoulit.visitseoul.OfficialPlaceView;

/**
 * 영상 분석 응답 (DEV-SPEC 6.1 + 11.3·11.9·11.10)
 * isCachedResult: 저장해 둔 결과를 돌려준 것이면 true, shareId: 공유 주소용 ID
 * suspiciousInstructionSignals: 인젝션 의심을 낸 신호 (MODEL, PATTERN / 예전 저장 결과는 빈 목록)
 */
public record AnalysisResponse(
        Long analysisId,
        AnalysisStatus status,
        VideoSummary video,
        boolean hasSuspiciousInstruction,
        long elapsedMilliseconds,
        List<PlaceCard> places,
        List<PipelineStepSummary> pipelineSteps,
        VideoInsight insight,
        String retrievalMode,
        RawModelOutputs rawModelOutputs,
        String shareId,
        OffsetDateTime createdAt,
        boolean isCachedResult,
        List<String> suspiciousInstructionSignals) {

    public AnalysisResponse {
        suspiciousInstructionSignals =
                suspiciousInstructionSignals == null ? List.of() : List.copyOf(suspiciousInstructionSignals);
    }

    /**
     * 같은 내용에 저장 결과 표시만 켠 응답
     */
    public AnalysisResponse toCachedResult() {
        return new AnalysisResponse(
                analysisId, status, video, hasSuspiciousInstruction, elapsedMilliseconds, places, pipelineSteps,
                insight, retrievalMode, rawModelOutputs, shareId, createdAt, true,
                suspiciousInstructionSignals);
    }

    /**
     * 저장용 응답: 위치만 확인한 가게 정보 제거 (카카오 지도 값은 저장 금지)
     */
    public AnalysisResponse withoutLocatedPlaces() {
        return new AnalysisResponse(
                analysisId, status, video, hasSuspiciousInstruction, elapsedMilliseconds,
                places.stream().map(PlaceCard::withoutLocatedPlace).toList(), pipelineSteps,
                insight, retrievalMode, rawModelOutputs, shareId, createdAt, isCachedResult,
                suspiciousInstructionSignals);
    }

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
     * 장소 카드 1장 (미확인이면 official·realtime은 null, locatedPlace가 있으면 mapLinks만 채움)
     * evidenceSource: TEXT 또는 THUMBNAIL, matchCandidates: S4에 넘긴 후보(최대 5)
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
            RealtimeUnavailableReason realtimeUnavailableReason,
            String evidenceSource,
            List<MatchCandidateView> matchCandidates,
            MapLinks mapLinks,
            LocatedPlace locatedPlace) {

        // 지도 링크도 같은 출처의 좌표라 함께 제거
        PlaceCard withoutLocatedPlace() {
            if (locatedPlace == null) {
                return this;
            }
            return new PlaceCard(
                    placeMentionId, nameOriginal, displayName, category, evidence, confidence, matchStatus, official,
                    realtime, realtimeUnavailableReason, evidenceSource, matchCandidates, null, null);
        }
    }

    /**
     * 후보 1건 (source: VECTOR, KEYWORD, BOTH / similarity: 0~1, 키워드만이면 null)
     */
    public record MatchCandidateView(
            String contentId, String title, String address, String source, Double similarity, boolean isChosen) {
    }

    /**
     * 검증을 통과한 S2·S4 구조화 출력 (S4를 건너뛰었으면 matchJudgement는 null)
     */
    public record RawModelOutputs(JsonNode extraction, JsonNode matchJudgement) {
    }
}
