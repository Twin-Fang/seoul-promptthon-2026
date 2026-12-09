package kr.twinfang.seoulit.timeline;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import kr.twinfang.seoulit.analysis.PlaceKeyBuilder;
import kr.twinfang.seoulit.extraction.ExtractedPlace;
import kr.twinfang.seoulit.timeline.MergedTimeline.MergedPlace;
import kr.twinfang.seoulit.timeline.MergedTimeline.MergedSegment;
import org.springframework.stereotype.Component;

/**
 * 구간별 읽기 결과 합치기: 같은 장소 한 곳으로 모으기(이름 키), 장소마다 등장 구간 기록
 * 시각은 분석 서버 값 그대로 (모델이 만든 시각 없음)
 */
@Component
public class TimelineAssembler {

    public MergedTimeline mergeReadings(List<AnalyzerSegment> segments, List<SegmentReading> readings) {
        Map<String, ExtractedPlace> firstPlaceByKey = new LinkedHashMap<>();
        Map<String, List<TimeRange>> appearancesByKey = new LinkedHashMap<>();
        List<MergedSegment> mergedSegments = new ArrayList<>();
        for (int index = 0; index < segments.size(); index++) {
            AnalyzerSegment segment = segments.get(index);
            // 읽기에 실패한 구간(null)은 빈 구간으로 유지
            SegmentReading reading = readings.get(index) == null
                    ? new SegmentReading("", List.of(), List.of(), false)
                    : readings.get(index);
            List<String> placeKeys = new ArrayList<>();
            for (ExtractedPlace place : reading.places()) {
                String placeKey = PlaceKeyBuilder.buildNameKey(place.nameEn(), place.nameKo(), place.nameOriginal());
                if (isUnnamed(place)) {
                    continue;
                }
                firstPlaceByKey.putIfAbsent(placeKey, place);
                List<TimeRange> appearances = appearancesByKey.computeIfAbsent(placeKey, key -> new ArrayList<>());
                if (!placeKeys.contains(placeKey)) {
                    placeKeys.add(placeKey);
                    appearances.add(new TimeRange(segment.startSeconds(), segment.endSeconds()));
                }
            }
            mergedSegments.add(new MergedSegment(
                    segment.startSeconds(), segment.endSeconds(), nullToEmpty(segment.speechText()),
                    reading.seenSummary(), reading.visibleTexts(), placeKeys, segment.imageBase64()));
        }
        List<MergedPlace> mergedPlaces = firstPlaceByKey.entrySet().stream()
                .map(entry -> new MergedPlace(entry.getKey(), entry.getValue(), appearancesByKey.get(entry.getKey())))
                .toList();
        return new MergedTimeline(mergedSegments, mergedPlaces);
    }

    private boolean isUnnamed(ExtractedPlace place) {
        return isBlank(place.nameOriginal()) && isBlank(place.nameKo()) && isBlank(place.nameEn());
    }

    private boolean isBlank(String text) {
        return text == null || text.isBlank();
    }

    private String nullToEmpty(String text) {
        return text == null ? "" : text;
    }
}
