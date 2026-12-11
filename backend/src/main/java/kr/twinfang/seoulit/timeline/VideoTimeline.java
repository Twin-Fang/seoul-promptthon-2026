package kr.twinfang.seoulit.timeline;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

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

    /**
     * 합쳐진 장소 카드 번호 반영: 장면의 장소 번호 교체, 같은 카드로 모인 등장 구간은 합쳐 시각 순
     */
    public VideoTimeline withMergedPlaces(Map<Long, Long> keeperIdByMergedId) {
        List<Scene> remappedScenes = segments.stream()
                .map(scene -> new Scene(
                        scene.startSeconds(), scene.endSeconds(), scene.speechText(), scene.seenSummary(),
                        scene.visibleTexts(),
                        scene.placeMentionIds().stream()
                                .map(id -> keeperIdByMergedId.getOrDefault(id, id))
                                .distinct()
                                .toList(),
                        scene.thumbnailBase64(), scene.imageUrl()))
                .toList();
        Map<Long, List<TimeRange>> appearancesByKeeperId = new LinkedHashMap<>();
        Map<Long, Boolean> isFoundInVideoByKeeperId = new LinkedHashMap<>();
        places.forEach(place -> {
            Long keeperId = keeperIdByMergedId.getOrDefault(place.placeMentionId(), place.placeMentionId());
            appearancesByKeeperId.computeIfAbsent(keeperId, id -> new ArrayList<>()).addAll(place.appearances());
            isFoundInVideoByKeeperId.merge(keeperId, place.isFoundInVideo(), Boolean::logicalOr);
        });
        List<PlaceAppearance> mergedPlaces = appearancesByKeeperId.entrySet().stream()
                .map(entry -> new PlaceAppearance(
                        entry.getKey(),
                        entry.getValue().stream()
                                .distinct()
                                .sorted(java.util.Comparator.comparingDouble(TimeRange::startSeconds))
                                .toList(),
                        isFoundInVideoByKeeperId.get(entry.getKey())))
                .toList();
        return new VideoTimeline(durationSeconds, remappedScenes, mergedPlaces);
    }
}
