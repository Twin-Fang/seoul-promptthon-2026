package kr.twinfang.seoulit.analysis;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.util.List;
import kr.twinfang.seoulit.calllog.CallLogRecorder;
import kr.twinfang.seoulit.calllog.CallTarget;
import kr.twinfang.seoulit.calllog.CallTrace;
import kr.twinfang.seoulit.calllog.FallbackKind;
import kr.twinfang.seoulit.extraction.PlaceExtractionResult;
import kr.twinfang.seoulit.video.CollectedVideo;
import kr.twinfang.seoulit.video.Video;
import kr.twinfang.seoulit.video.VideoStore;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * 분석 결과 저장: 영상 > 분석(요약 정보·검색 방식 포함) > 장소 언급 > 호출 기록 (한 트랜잭션)
 * 캡션 원문은 저장하지 않음
 */
@Service
@RequiredArgsConstructor
public class AnalysisResultStore {

    private final VideoStore videoStore;
    private final AnalysisRepository analysisRepository;
    private final PlaceMentionRepository placeMentionRepository;
    private final CallLogRecorder callLogRecorder;
    private final ObjectMapper objectMapper;

    /**
     * 완료된 분석 저장 (장소 0곳이면 NO_PLACE)
     */
    @Transactional
    public StoredAnalysis saveCompletedAnalysis(
            AnalysisCommand analysisCommand,
            CollectedVideo collectedVideo,
            PlaceExtractionResult extractionResult,
            PlaceMatchingOutcome matchingOutcome,
            long elapsedMilliseconds,
            CallTrace callTrace) {
        List<PlaceOutcome> placeOutcomes = matchingOutcome.placeOutcomes();
        Video video = videoStore.saveCollectedVideo(
                collectedVideo, analysisCommand.source(), extractionResult.contentLanguage());
        video.recordCollectionQuery(analysisCommand.collectionQuery());
        AnalysisStatus status = placeOutcomes.isEmpty() ? AnalysisStatus.NO_PLACE : AnalysisStatus.SUCCEEDED;
        Analysis analysis = analysisRepository.save(Analysis.create(
                video,
                analysisCommand.uiLanguage(),
                status,
                extractionResult.hasSuspiciousInstruction(),
                analysisCommand.isSubmittedByTraveler(),
                elapsedMilliseconds,
                matchingOutcome.retrievalMode(),
                writeJson(extractionResult.insight())));
        analysis.markReusable(
                AnalysisInputKey.build(collectedVideo.externalVideoId(), analysisCommand.uiLanguage(),
                        analysisCommand.collectRequest().captionText()),
                isFullResult(callTrace));
        List<PlaceMention> placeMentions = placeMentionRepository.saveAll(placeOutcomes.stream()
                .map(placeOutcome -> PlaceMention.create(
                        analysis,
                        placeOutcome.extractedPlace(),
                        placeOutcome.isMatched() ? placeOutcome.resolvedOfficialPlace().officialPlace() : null))
                .toList());
        callLogRecorder.saveTrace(callTrace, analysis.getId());
        return new StoredAnalysis(video, analysis, placeMentions);
    }

    /**
     * 실패한 분석 저장 (영상을 수집한 뒤 실패했으면 FAILED 분석도 남김, 호출 기록은 항상 저장)
     */
    @Transactional
    public void saveFailedAnalysis(
            AnalysisCommand analysisCommand, CollectedVideo collectedVideo, long elapsedMilliseconds,
            CallTrace callTrace) {
        if (collectedVideo == null) {
            callLogRecorder.saveTrace(callTrace, null);
            return;
        }
        Video video = videoStore.saveCollectedVideo(collectedVideo, analysisCommand.source(), null);
        video.recordCollectionQuery(analysisCommand.collectionQuery());
        Analysis analysis = analysisRepository.save(Analysis.create(
                video,
                analysisCommand.uiLanguage(),
                AnalysisStatus.FAILED,
                false,
                analysisCommand.isSubmittedByTraveler(),
                elapsedMilliseconds,
                null,
                null));
        callLogRecorder.saveTrace(callTrace, analysis.getId());
    }

    /**
     * 분석 행 없이 호출 기록만 저장 (저장 결과를 돌려주고 끝난 요청)
     */
    @Transactional
    public void saveCallsWithoutAnalysis(CallTrace callTrace) {
        callLogRecorder.saveTrace(callTrace, null);
    }

    // 데이터 서버 호출 실패나 규칙 대체 판정이 있으면 불완전 (다시 넣으면 곧 새로 분석)
    private boolean isFullResult(CallTrace callTrace) {
        return callTrace.findAll().stream().noneMatch(callRecord ->
                (callRecord.target() == CallTarget.VISIT_SEOUL_MCP && !callRecord.isSuccess())
                        || FallbackKind.RULE_BASED_JUDGE.getOperationName().equals(callRecord.operation()));
    }

    private String writeJson(Object value) {
        try {
            return objectMapper.writeValueAsString(value);
        } catch (JsonProcessingException exception) {
            throw new IllegalStateException("Failed to serialize analysis insight", exception);
        }
    }
}
