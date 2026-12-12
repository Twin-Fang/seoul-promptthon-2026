package kr.twinfang.seoulit.analysis;

import com.fasterxml.jackson.databind.ObjectMapper;
import java.util.ArrayList;
import java.util.List;
import kr.twinfang.seoulit.analysis.MapLinkBuilder.MapLinks;
import kr.twinfang.seoulit.visitseoul.LocatedPlace;
import kr.twinfang.seoulit.analysis.AnalysisResponse.MatchCandidateView;
import kr.twinfang.seoulit.analysis.AnalysisResponse.PlaceCard;
import kr.twinfang.seoulit.analysis.AnalysisResponse.RawModelOutputs;
import kr.twinfang.seoulit.analysis.AnalysisResponse.VideoSummary;
import kr.twinfang.seoulit.citydata.RealtimeUnavailableReason;
import kr.twinfang.seoulit.common.SeoulTime;
import kr.twinfang.seoulit.extraction.PlaceCategory;
import kr.twinfang.seoulit.extraction.PlaceExtractionResult;
import kr.twinfang.seoulit.matching.MatchCandidate;
import kr.twinfang.seoulit.matching.PlaceMatchJudgementList;
import kr.twinfang.seoulit.video.CollectedVideo;
import kr.twinfang.seoulit.video.Video;
import kr.twinfang.seoulit.visitseoul.OfficialPlaceView;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

/**
 * 분석 응답 조립: 저장 결과 + 엔진 결과 > 영상 요약, 장소 카드(후보·지도 링크 포함), 처리 과정, 요약 정보, 모델 출력
 */
@Component
@RequiredArgsConstructor
public class AnalysisResponseAssembler {

    private static final String KOREAN_UI_LANGUAGE = "ko";
    private static final double SIMILARITY_ROUNDING_FACTOR = 1000.0;

    private final ObjectMapper objectMapper;

    public AnalysisResponse assemble(
            StoredAnalysis storedAnalysis,
            CollectedVideo collectedVideo,
            PlaceExtractionResult extractionResult,
            PlaceMatchingOutcome matchingOutcome,
            List<PipelineStepSummary> pipelineSteps) {
        Analysis analysis = storedAnalysis.analysis();
        List<PlaceOutcome> placeOutcomes = matchingOutcome.placeOutcomes();
        List<PlaceCard> placeCards = new ArrayList<>();
        for (int placeIndex = 0; placeIndex < placeOutcomes.size(); placeIndex++) {
            placeCards.add(toPlaceCard(
                    storedAnalysis.placeMentions().get(placeIndex),
                    placeOutcomes.get(placeIndex),
                    analysis.getUiLanguage()));
        }
        return new AnalysisResponse(
                analysis.getId(),
                analysis.getStatus(),
                toVideoSummary(storedAnalysis.video(), collectedVideo.hasFullMetadata()),
                analysis.hasSuspiciousInstruction(),
                analysis.getElapsedMilliseconds(),
                placeCards,
                pipelineSteps,
                extractionResult.insight(),
                matchingOutcome.retrievalMode().name(),
                toRawModelOutputs(extractionResult, matchingOutcome.judgementOutput()),
                analysis.getShareId(),
                SeoulTime.toOffsetDateTime(analysis.getCreatedAt()),
                false,
                extractionResult.suspiciousInstructionSignals().stream().map(Enum::name).toList(),
                null,
                analysis.getUiLanguage());
    }

    private RawModelOutputs toRawModelOutputs(
            PlaceExtractionResult extractionResult, PlaceMatchJudgementList judgementOutput) {
        return new RawModelOutputs(
                objectMapper.valueToTree(extractionResult.validatedOutput()),
                judgementOutput == null ? null : objectMapper.valueToTree(judgementOutput));
    }

    private VideoSummary toVideoSummary(Video video, boolean hasFullMetadata) {
        return new VideoSummary(
                video.getPlatform().name(),
                video.getExternalVideoId(),
                video.getUrl(),
                video.getTitle(),
                video.getChannelTitle(),
                video.getThumbnailUrl(),
                hasFullMetadata);
    }

    // 타임라인에서 새로 찾은 장소에도 같은 카드 규칙을 씀
    public PlaceCard toPlaceCard(PlaceMention placeMention, PlaceOutcome placeOutcome, String uiLanguage) {
        String evidenceSource = placeOutcome.extractedPlace().evidenceSource().name();
        List<MatchCandidateView> matchCandidateViews = placeOutcome.matchCandidates().stream()
                .map(matchCandidate -> toMatchCandidateView(matchCandidate, placeOutcome))
                .toList();
        if (!placeOutcome.isMatched()) {
            return new PlaceCard(
                    placeMention.getId(),
                    placeMention.getNameOriginal(),
                    chooseExtractedName(placeMention, uiLanguage),
                    placeMention.getCategory(),
                    placeMention.getEvidence(),
                    placeMention.getConfidence(),
                    MatchStatus.UNVERIFIED,
                    null,
                    null,
                    RealtimeUnavailableReason.NOT_MATCHED,
                    evidenceSource,
                    matchCandidateViews,
                    buildLocatedPlaceLinks(placeOutcome.locatedPlace()),
                    placeOutcome.locatedPlace(),
                    placeOutcome.verifiedSources(),
                    placeOutcome.matchResult());
        }
        OfficialPlaceView officialPlaceView = placeOutcome.resolvedOfficialPlace().officialPlaceView();
        return new PlaceCard(
                placeMention.getId(),
                placeMention.getNameOriginal(),
                officialPlaceView.title() != null ? officialPlaceView.title() : placeMention.getNameOriginal(),
                PlaceCategory.resolveCategoryGroup(placeMention.getCategory(),
                        placeOutcome.resolvedOfficialPlace().officialPlace().getCategoryGroup()),
                placeMention.getEvidence(),
                placeMention.getConfidence(),
                MatchStatus.MATCHED,
                officialPlaceView,
                placeOutcome.realtimeResult().realtime(),
                placeOutcome.realtimeResult().unavailableReason(),
                evidenceSource,
                matchCandidateViews,
                MapLinkBuilder.buildPlaceLinks(
                        placeOutcome.resolvedOfficialPlace().officialPlace().getTitleKo(),
                        officialPlaceView.title(),
                        officialPlaceView.latitude(),
                        officialPlaceView.longitude()),
                null,
                placeOutcome.verifiedSources(),
                placeOutcome.matchResult());
    }

    // 위치만 확인한 가게의 지도 링크 (카카오가 준 장소 주소가 있으면 우선)
    private MapLinks buildLocatedPlaceLinks(LocatedPlace locatedPlace) {
        if (locatedPlace == null) {
            return null;
        }
        MapLinks mapLinks = MapLinkBuilder.buildPlaceLinks(
                locatedPlace.name(), locatedPlace.name(), locatedPlace.latitude(), locatedPlace.longitude());
        if (mapLinks == null || locatedPlace.mapUrl() == null) {
            return mapLinks;
        }
        return new MapLinks(mapLinks.googleMaps(), mapLinks.naverMap(), locatedPlace.mapUrl());
    }

    // isChosen: 대조가 끝까지 성립한 장소의 고른 후보만 true
    private MatchCandidateView toMatchCandidateView(MatchCandidate matchCandidate, PlaceOutcome placeOutcome) {
        String contentId = matchCandidate.candidate().contentId();
        Double roundedSimilarity = matchCandidate.similarity() == null
                ? null
                : Math.round(matchCandidate.similarity() * SIMILARITY_ROUNDING_FACTOR) / SIMILARITY_ROUNDING_FACTOR;
        return new MatchCandidateView(
                contentId,
                matchCandidate.candidate().title(),
                matchCandidate.candidate().address(),
                matchCandidate.source().name(),
                roundedSimilarity,
                placeOutcome.isMatched() && contentId.equals(placeOutcome.chosenContentId()));
    }

    // 화면 언어에 맞는 추출 이름 (ko: 한국어 이름, 그 외: 영어 이름, 없으면 원문)
    private String chooseExtractedName(PlaceMention placeMention, String uiLanguage) {
        String localizedName =
                KOREAN_UI_LANGUAGE.equals(uiLanguage) ? placeMention.getNameKo() : placeMention.getNameEn();
        return localizedName != null ? localizedName : placeMention.getNameOriginal();
    }
}
