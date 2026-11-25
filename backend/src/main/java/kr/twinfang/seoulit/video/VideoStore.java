package kr.twinfang.seoulit.video;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * 영상 저장: 같은 외부 ID면 메타데이터 갱신, 없으면 새로 등록
 */
@Service
@RequiredArgsConstructor
public class VideoStore {

    private final VideoRepository videoRepository;

    /**
     * 수집 결과 저장 (유입 경로는 처음 등록될 때 값 유지)
     */
    @Transactional
    public Video saveCollectedVideo(CollectedVideo collectedVideo, VideoSource source, String detectedLanguage) {
        Video video = videoRepository.findByExternalVideoId(collectedVideo.externalVideoId())
                .map(existingVideo -> {
                    existingVideo.updateMetadata(collectedVideo);
                    return existingVideo;
                })
                .orElseGet(() -> Video.create(collectedVideo, source));
        video.fillContentLanguageIfMissing(detectedLanguage);
        return videoRepository.save(video);
    }

    /**
     * 완료된 분석(FAILED 제외)이 있는 영상인지 확인
     */
    @Transactional(readOnly = true)
    public boolean hasAnalyzedVideo(String externalVideoId) {
        return videoRepository.countCompletedAnalyses(externalVideoId) > 0;
    }
}
