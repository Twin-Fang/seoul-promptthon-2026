package kr.twinfang.seoulit.analysis;

import kr.twinfang.seoulit.video.CollectedVideo;
import kr.twinfang.seoulit.video.VideoCollectRequest;
import kr.twinfang.seoulit.video.VideoSource;

/**
 * 엔진 실행 입력: 수집 대상, 화면 언어, 유입 경로, 수집 검색어(YouTube 수집만, 그 외 null)
 */
public record AnalysisCommand(
        VideoCollectRequest collectRequest, String uiLanguage, VideoSource source, boolean isSubmittedByTraveler,
        String collectionQuery) {

    public static AnalysisCommand createForTravelerSubmission(String url, String captionText, String uiLanguage) {
        return new AnalysisCommand(
                VideoCollectRequest.createForSubmission(url, captionText), uiLanguage, VideoSource.SUBMITTED, true,
                null);
    }

    public static AnalysisCommand createForCollectedUrl(String url, String uiLanguage, String collectionQuery) {
        return new AnalysisCommand(
                VideoCollectRequest.createForSubmission(url, null), uiLanguage, VideoSource.COLLECTED, false,
                collectionQuery);
    }

    public static AnalysisCommand createForSampleVideo(CollectedVideo sampleVideo, String uiLanguage) {
        return new AnalysisCommand(VideoCollectRequest.createForPreset(sampleVideo), uiLanguage, VideoSource.SAMPLE, false,
                null);
    }
}
