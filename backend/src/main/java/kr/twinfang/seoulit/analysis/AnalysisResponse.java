package kr.twinfang.seoulit.analysis;

import com.fasterxml.jackson.databind.node.ObjectNode;
import com.fasterxml.jackson.databind.JsonNode;
import java.time.OffsetDateTime;
import java.util.List;
import kr.twinfang.seoulit.timeline.VideoTimeline;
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
        List<String> suspiciousInstructionSignals,
        VideoTimeline timeline,
        String uiLanguage) {

    private static final String DEFAULT_UI_LANGUAGE = "en";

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
                suspiciousInstructionSignals, timeline, uiLanguage);
    }

    /**
     * 영상 타임라인을 합친 응답 (장소 카드 목록 교체)
     */
    public AnalysisResponse withTimeline(
            AnalysisStatus mergedStatus, List<PlaceCard> mergedPlaces, VideoTimeline videoTimeline) {
        return new AnalysisResponse(
                analysisId, mergedStatus, video, hasSuspiciousInstruction, elapsedMilliseconds, mergedPlaces,
                pipelineSteps, insight, retrievalMode, rawModelOutputs, shareId, createdAt, isCachedResult,
                suspiciousInstructionSignals, videoTimeline, uiLanguage);
    }

    /**
     * 장소 카드만 바꾼 응답
     */
    public AnalysisResponse withPlaces(List<PlaceCard> replacedPlaces) {
        return withTimeline(status, replacedPlaces, timeline);
    }

    // 이 필드가 없던 때의 저장 결과는 en
    public String uiLanguageOrDefault() {
        return uiLanguage == null ? DEFAULT_UI_LANGUAGE : uiLanguage;
    }

    /**
     * 저장용 응답: 위치만 확인한 가게 정보(카카오 지도 값)와 영상 화면 이미지 제거
     */
    public AnalysisResponse toStorableResponse() {
        return new AnalysisResponse(
                analysisId, status, video, hasSuspiciousInstruction, elapsedMilliseconds,
                places.stream().map(PlaceCard::withoutLocatedPlace).toList(), pipelineSteps,
                insight, retrievalMode, rawModelOutputs, shareId, createdAt, isCachedResult,
                suspiciousInstructionSignals, timeline == null ? null : timeline.withoutThumbnails(), uiLanguage);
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
            LocatedPlace locatedPlace,
            // 데이터 서버가 장소를 확인해 준 출처 (예전 저장 결과는 null)
            List<String> verifiedSources,
            // match_place 원본 (저장할 때 지도 검색 결과 제외)
            JsonNode matchResult) {

        // 저장 JSON의 null은 NullNode로 읽힘 > null로 통일
        public PlaceCard {
            matchResult = matchResult == null || matchResult.isNull() ? null : matchResult;
        }

        public PlaceCard(Long placeMentionId, String nameOriginal, String displayName, String category,
                String evidence, String confidence, MatchStatus matchStatus, OfficialPlaceView official,
                RealtimeAreaInfo realtime, RealtimeUnavailableReason realtimeUnavailableReason,
                String evidenceSource, List<MatchCandidateView> matchCandidates, MapLinks mapLinks,
                LocatedPlace locatedPlace, List<String> verifiedSources) {
            this(placeMentionId, nameOriginal, displayName, category, evidence, confidence, matchStatus, official,
                    realtime, realtimeUnavailableReason, evidenceSource, matchCandidates, mapLinks, locatedPlace,
                    verifiedSources, null);
        }

        // 합친 카드의 근거 (같은 장소의 다른 근거 합집합)
        PlaceCard withCategory(String correctedCategory) {
            return new PlaceCard(
                    placeMentionId, nameOriginal, displayName, correctedCategory, evidence, confidence, matchStatus,
                    official, realtime, realtimeUnavailableReason, evidenceSource, matchCandidates, mapLinks,
                    locatedPlace, verifiedSources, matchResult);
        }

        PlaceCard withEvidence(String mergedEvidence) {
            return new PlaceCard(
                    placeMentionId, nameOriginal, displayName, category, mergedEvidence, confidence, matchStatus,
                    official, realtime, realtimeUnavailableReason, evidenceSource, matchCandidates, mapLinks,
                    locatedPlace, verifiedSources, matchResult);
        }

        PlaceCard withDisplayName(String localizedDisplayName) {
            return new PlaceCard(
                    placeMentionId, nameOriginal, localizedDisplayName, category, evidence, confidence, matchStatus,
                    official, realtime, realtimeUnavailableReason, evidenceSource, matchCandidates, mapLinks,
                    locatedPlace, verifiedSources, matchResult);
        }

        PlaceCard withOfficial(OfficialPlaceView localizedOfficial) {
            return new PlaceCard(
                    placeMentionId, nameOriginal, displayName, category, evidence, confidence, matchStatus,
                    localizedOfficial, realtime, realtimeUnavailableReason, evidenceSource, matchCandidates, mapLinks,
                    locatedPlace, verifiedSources, matchResult);
        }

        PlaceCard withRealtime(RealtimeAreaInfo currentRealtime, RealtimeUnavailableReason currentReason) {
            return new PlaceCard(
                    placeMentionId, nameOriginal, displayName, category, evidence, confidence, matchStatus, official,
                    currentRealtime, currentReason, evidenceSource, matchCandidates, mapLinks, locatedPlace,
                    verifiedSources, matchResult);
        }

        // 지도 링크·확인 출처도 같은 조회에서 나와 함께 제거
        PlaceCard withoutLocatedPlace() {
            if (locatedPlace == null) {
                return new PlaceCard(
                        placeMentionId, nameOriginal, displayName, category, evidence, confidence, matchStatus,
                        official, realtime, realtimeUnavailableReason, evidenceSource, matchCandidates, mapLinks,
                        null, verifiedSources, withoutMapPlaces(matchResult));
            }
            return new PlaceCard(
                    placeMentionId, nameOriginal, displayName, category, evidence, confidence, matchStatus, official,
                    realtime, realtimeUnavailableReason, evidenceSource, matchCandidates, null, null,
                    List.of(), null);
        }

        // 카카오 지도 결과는 약관상 저장 금지
        private static JsonNode withoutMapPlaces(JsonNode matchResult) {
            if (!(matchResult instanceof ObjectNode objectNode)) {
                return matchResult;
            }
            ObjectNode storableResult = objectNode.deepCopy();
            storableResult.remove("mapPlaces");
            return storableResult;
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
