package kr.twinfang.seoulit.timeline;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Stream;
import kr.twinfang.seoulit.analysis.MatchStatus;
import kr.twinfang.seoulit.analysis.PipelineStepSummary;
import kr.twinfang.seoulit.analysis.PlaceKeyBuilder;
import kr.twinfang.seoulit.extraction.ExtractedPlace;
import kr.twinfang.seoulit.timeline.MergedTimeline.MergedPlace;
import kr.twinfang.seoulit.timeline.MergedTimeline.MergedSegment;
import kr.twinfang.seoulit.visitseoul.LocatedPlace;
import kr.twinfang.seoulit.visitseoul.OfficialPlaceView;
import org.springframework.stereotype.Component;

/**
 * 합친 타임라인 + 재단 공식 정보 대조 결과 > 응답: 같은 공식 장소로 풀린 장소는 하나로 합치고 구간의 장소 키도 새 키로 교체
 */
@Component
public class TimelineResponseBuilder {

    /**
     * officialViews: merged.places()와 같은 순서, 대조 실패는 null (locatedPlaces도 같음)
     */
    public TimelineResponse build(
            MergedTimeline merged, List<OfficialPlaceView> officialViews, List<LocatedPlace> locatedPlaces,
            String videoId, String url, String title,
            double durationSeconds, long elapsedMilliseconds, List<PipelineStepSummary> pipelineSteps) {
        Map<String, String> finalKeyByOriginalKey = new LinkedHashMap<>();
        Map<String, TimelineResponse.Place> placeByFinalKey = new LinkedHashMap<>();
        for (int index = 0; index < merged.places().size(); index++) {
            MergedPlace mergedPlace = merged.places().get(index);
            OfficialPlaceView officialView = officialViews.get(index);
            String finalKey = officialView == null
                    ? mergedPlace.placeKey()
                    : PlaceKeyBuilder.buildOfficialKey(officialView.baseId());
            finalKeyByOriginalKey.put(mergedPlace.placeKey(), finalKey);
            placeByFinalKey.merge(finalKey, toPlace(finalKey, mergedPlace, officialView, locatedPlaces.get(index)), this::joinAppearances);
        }
        List<TimelineResponse.Segment> segments = merged.segments().stream()
                .map(segment -> toSegment(segment, finalKeyByOriginalKey))
                .toList();
        return new TimelineResponse(
                new TimelineResponse.Video(videoId, url, title, durationSeconds),
                segments, List.copyOf(placeByFinalKey.values()), elapsedMilliseconds, pipelineSteps);
    }

    private TimelineResponse.Place toPlace(String finalKey, MergedPlace mergedPlace, OfficialPlaceView officialView,
            LocatedPlace locatedPlace) {
        ExtractedPlace extractedPlace = mergedPlace.extractedPlace();
        String displayName = Stream.of(
                        officialView == null ? null : officialView.title(), extractedPlace.nameKo(),
                        extractedPlace.nameEn(), extractedPlace.nameOriginal())
                .filter(name -> name != null && !name.isBlank())
                .findFirst()
                .orElse("");
        return new TimelineResponse.Place(
                finalKey, extractedPlace.nameOriginal(), displayName, extractedPlace.category().toCategoryGroup(),
                extractedPlace.evidence(), extractedPlace.confidence().toApiValue(),
                officialView == null ? MatchStatus.UNVERIFIED : MatchStatus.MATCHED, officialView,
                mergedPlace.appearances(), locatedPlace);
    }

    private TimelineResponse.Place joinAppearances(TimelineResponse.Place first, TimelineResponse.Place second) {
        List<TimeRange> appearances = new ArrayList<>(first.appearances());
        appearances.addAll(second.appearances());
        appearances.sort(Comparator.comparingDouble(TimeRange::startSeconds));
        return new TimelineResponse.Place(
                first.placeKey(), first.nameOriginal(), first.displayName(), first.category(), first.evidence(),
                first.confidence(), first.matchStatus(), first.official(), appearances,
                first.locatedPlace());
    }

    private TimelineResponse.Segment toSegment(MergedSegment segment, Map<String, String> finalKeyByOriginalKey) {
        List<String> placeKeys = segment.placeKeys().stream()
                .map(key -> finalKeyByOriginalKey.getOrDefault(key, key))
                .distinct()
                .toList();
        return new TimelineResponse.Segment(
                segment.startSeconds(), segment.endSeconds(), segment.speechText(), segment.seenSummary(),
                segment.visibleTexts(), placeKeys, segment.imageBase64());
    }
}
