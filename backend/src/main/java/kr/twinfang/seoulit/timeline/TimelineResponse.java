package kr.twinfang.seoulit.timeline;

import java.util.List;
import kr.twinfang.seoulit.analysis.MatchStatus;
import kr.twinfang.seoulit.analysis.PipelineStepSummary;
import kr.twinfang.seoulit.visitseoul.LocatedPlace;
import kr.twinfang.seoulit.visitseoul.OfficialPlaceView;

/**
 * 타임라인 분석 응답: 영상, 시각 순 구간(대표 화면 포함), 장소(재단 공식 정보와 등장 구간 포함), 단계별 처리 과정
 * pipelineSteps: S1 분석 서버, S2 구간별 판독, S3~S6 재단 데이터 대조 (예전 저장 결과는 null)
 */
public record TimelineResponse(
        Video video, List<Segment> segments, List<Place> places, long elapsedMilliseconds,
        List<PipelineStepSummary> pipelineSteps) {

    public TimelineResponse(Video video, List<Segment> segments, List<Place> places, long elapsedMilliseconds) {
        this(video, segments, places, elapsedMilliseconds, null);
    }

    /**
     * 저장용 응답: 영상 화면 이미지와 위치만 확인한 가게 정보(카카오 지도 값) 제거
     */
    TimelineResponse toStorableResponse() {
        return new TimelineResponse(
                video,
                segments.stream()
                        .map(segment -> new Segment(
                                segment.startSeconds(), segment.endSeconds(), segment.speechText(),
                                segment.seenSummary(), segment.visibleTexts(), segment.placeKeys(), null))
                        .toList(),
                places.stream()
                        .map(place -> new Place(
                                place.placeKey(), place.nameOriginal(), place.displayName(), place.category(),
                                place.evidence(), place.confidence(), place.matchStatus(), place.official(),
                                place.appearances(), null))
                        .toList(),
                elapsedMilliseconds,
                pipelineSteps);
    }

    public record Video(String videoId, String url, String title, double durationSeconds) {
    }

    public record Segment(
            double startSeconds, double endSeconds, String speechText, String seenSummary, List<String> visibleTexts,
            List<String> placeKeys, String thumbnailBase64) {
    }

    /**
     * 장소 1건 (미확인이면 official은 null, locatedPlace는 위치만 확인한 가게): appearances는 이 장소가 나온 구간
     */
    public record Place(
            String placeKey, String nameOriginal, String displayName, String category, String evidence,
            String confidence, MatchStatus matchStatus, OfficialPlaceView official, List<TimeRange> appearances,
            LocatedPlace locatedPlace) {
    }
}
