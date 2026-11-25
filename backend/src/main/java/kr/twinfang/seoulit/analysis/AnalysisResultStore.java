package kr.twinfang.seoulit.analysis;

import java.util.List;
import kr.twinfang.seoulit.calllog.CallLogRecorder;
import kr.twinfang.seoulit.calllog.CallTrace;
import kr.twinfang.seoulit.extraction.PlaceExtractionResult;
import kr.twinfang.seoulit.video.CollectedVideo;
import kr.twinfang.seoulit.video.Video;
import kr.twinfang.seoulit.video.VideoStore;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * 분석 결과 저장: 영상 > 분석 > 장소 언급 > 호출 기록 (한 트랜잭션)
 * 캡션 원문은 저장하지 않음
 */
@Service
@RequiredArgsConstructor
public class AnalysisResultStore {

    private final VideoStore videoStore;
    private final AnalysisRepository analysisRepository;
    private final PlaceMentionRepository placeMentionRepository;
    private final CallLogRecorder callLogRecorder;

    /**
     * 완료된 분석 저장 (장소 0곳이면 NO_PLACE)
     */
    @Transactional
    public StoredAnalysis saveCompletedAnalysis(
            AnalysisCommand analysisCommand,
            CollectedVideo collectedVideo,
            PlaceExtractionResult extractionResult,
            List<PlaceOutcome> placeOutcomes,
            long elapsedMilliseconds,
            CallTrace callTrace) {
        Video video = videoStore.saveCollectedVideo(
                collectedVideo, analysisCommand.source(), extractionResult.contentLanguage());
        AnalysisStatus status = placeOutcomes.isEmpty() ? AnalysisStatus.NO_PLACE : AnalysisStatus.SUCCEEDED;
        Analysis analysis = analysisRepository.save(Analysis.create(
                video,
                analysisCommand.uiLanguage(),
                status,
                extractionResult.hasSuspiciousInstruction(),
                analysisCommand.isSubmittedByTraveler(),
                elapsedMilliseconds));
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
        Analysis analysis = analysisRepository.save(Analysis.create(
                video,
                analysisCommand.uiLanguage(),
                AnalysisStatus.FAILED,
                false,
                analysisCommand.isSubmittedByTraveler(),
                elapsedMilliseconds));
        callLogRecorder.saveTrace(callTrace, analysis.getId());
    }
}
