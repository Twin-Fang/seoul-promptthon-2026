package kr.twinfang.seoulit.analysis;

import java.util.ArrayList;
import java.util.List;
import kr.twinfang.seoulit.analysis.AnalysisResponse.PlaceCard;
import kr.twinfang.seoulit.analysis.AnalysisResponse.VideoSummary;
import kr.twinfang.seoulit.citydata.RealtimeUnavailableReason;
import kr.twinfang.seoulit.video.CollectedVideo;
import kr.twinfang.seoulit.video.Video;
import kr.twinfang.seoulit.visitseoul.OfficialPlaceView;
import org.springframework.stereotype.Component;

/**
 * 분석 응답 조립: 저장 결과 + 엔진 결과 > 영상 요약, 장소 카드, 처리 과정
 */
@Component
public class AnalysisResponseAssembler {

    private static final String KOREAN_UI_LANGUAGE = "ko";

    public AnalysisResponse assemble(
            StoredAnalysis storedAnalysis,
            CollectedVideo collectedVideo,
            List<PlaceOutcome> placeOutcomes,
            List<PipelineStepSummary> pipelineSteps) {
        Analysis analysis = storedAnalysis.analysis();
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
                pipelineSteps);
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

    private PlaceCard toPlaceCard(PlaceMention placeMention, PlaceOutcome placeOutcome, String uiLanguage) {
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
                    RealtimeUnavailableReason.NOT_MATCHED);
        }
        OfficialPlaceView officialPlaceView = placeOutcome.resolvedOfficialPlace().officialPlaceView();
        return new PlaceCard(
                placeMention.getId(),
                placeMention.getNameOriginal(),
                officialPlaceView.title() != null ? officialPlaceView.title() : placeMention.getNameOriginal(),
                placeMention.getCategory(),
                placeMention.getEvidence(),
                placeMention.getConfidence(),
                MatchStatus.MATCHED,
                officialPlaceView,
                placeOutcome.realtimeResult().realtime(),
                placeOutcome.realtimeResult().unavailableReason());
    }

    // 화면 언어에 맞는 추출 이름 (ko: 한국어 이름, 그 외: 영어 이름, 없으면 원문)
    private String chooseExtractedName(PlaceMention placeMention, String uiLanguage) {
        String localizedName =
                KOREAN_UI_LANGUAGE.equals(uiLanguage) ? placeMention.getNameKo() : placeMention.getNameEn();
        return localizedName != null ? localizedName : placeMention.getNameOriginal();
    }
}
