package kr.twinfang.seoulit.timeline;

import java.util.List;

/**
 * 분석 결과에 합친 영상 타임라인: 장면 목록, 장소 카드별 등장 구간
 * 장소 정보는 응답의 places(장소 카드)에 두고 여기서는 placeMentionId로만 연결
 */
public record VideoTimeline(double durationSeconds, List<Scene> segments, List<PlaceAppearance> places) {

    // 장면 1건 (thumbnailBase64: 방금 분석한 응답에만 있음, imageUrl: 저장소에 둔 캡처 경로, 없으면 null)
    public record Scene(
            double startSeconds, double endSeconds, String speechText, String seenSummary, List<String> visibleTexts,
            List<Long> placeMentionIds, String thumbnailBase64, String imageUrl) {
    }

    // isFoundInVideo: 첫 분석에는 없고 영상 화면·음성에서 새로 찾은 장소
    public record PlaceAppearance(Long placeMentionId, List<TimeRange> appearances, boolean isFoundInVideo) {
    }

    /**
     * 저장용: 영상 화면 이미지 제거
     */
    public VideoTimeline withoutThumbnails() {
        return new VideoTimeline(
                durationSeconds,
                segments.stream()
                        .map(scene -> new Scene(
                                scene.startSeconds(), scene.endSeconds(), scene.speechText(), scene.seenSummary(),
                                scene.visibleTexts(), scene.placeMentionIds(), null, scene.imageUrl()))
                        .toList(),
                places);
    }
}
