package kr.twinfang.seoulit.timeline;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Objects;
import java.util.Set;
import java.util.TreeSet;
import kr.twinfang.seoulit.analysis.PlaceKeyBuilder;
import kr.twinfang.seoulit.extraction.AmbiguousPlaceRule;
import kr.twinfang.seoulit.extraction.ExtractedPlace;
import kr.twinfang.seoulit.extraction.ExtractionConfidence;
import kr.twinfang.seoulit.timeline.MergedTimeline.MergedPlace;
import kr.twinfang.seoulit.timeline.MergedTimeline.MergedSegment;
import org.springframework.stereotype.Component;

/**
 * 구간별 읽기 결과 합치기: 같은 장소 한 곳으로 모으기(SimilarPlaceNames), 장소마다 등장 구간 기록
 * 제외 2개(AmbiguousPlaceRule): 동네 이름만 있는 것, 모든 구간에서 확신도 LOW인 장소
 * 시각은 분석 서버 값 그대로 (모델이 만든 시각 없음)
 */
@Component
public class TimelineAssembler {

    /**
     * 같은 장소 묶기 > 묶음마다 대표 표기 선택 > 구간에 장소 키 연결
     */
    public MergedTimeline mergeReadings(List<AnalyzerSegment> segments, List<SegmentReading> readings) {
        // 한 구간이라도 확신도가 LOW보다 높으면 유지
        List<PlaceGroup> placeGroups = groupSimilarPlaces(segments.size(), readings).stream()
                .filter(group -> !AmbiguousPlaceRule.isLowConfidence(group.selectRepresentative()))
                .toList();
        List<List<String>> placeKeysBySegment = new ArrayList<>();
        segments.forEach(segment -> placeKeysBySegment.add(new ArrayList<>()));
        List<MergedPlace> mergedPlaces = new ArrayList<>();
        for (PlaceGroup placeGroup : placeGroups) {
            ExtractedPlace representative = placeGroup.selectRepresentative();
            String placeKey = buildUniqueKey(representative, mergedPlaces);
            List<TimeRange> appearances = new ArrayList<>();
            for (int segmentIndex : placeGroup.segmentIndexes) {
                AnalyzerSegment segment = segments.get(segmentIndex);
                placeKeysBySegment.get(segmentIndex).add(placeKey);
                appearances.add(new TimeRange(segment.startSeconds(), segment.endSeconds()));
            }
            mergedPlaces.add(new MergedPlace(placeKey, representative, appearances));
        }
        List<MergedSegment> mergedSegments = new ArrayList<>();
        for (int index = 0; index < segments.size(); index++) {
            AnalyzerSegment segment = segments.get(index);
            SegmentReading reading = findReading(readings, index);
            mergedSegments.add(new MergedSegment(
                    segment.startSeconds(), segment.endSeconds(), nullToEmpty(segment.speechText()),
                    reading.seenSummary(), reading.visibleTexts(), placeKeysBySegment.get(index),
                    segment.imageBase64()));
        }
        return new MergedTimeline(mergedSegments, mergedPlaces);
    }

    // 번역 이름이 겹쳐 키가 같아지는 다른 장소는 원문으로 구분
    private String buildUniqueKey(ExtractedPlace place, List<MergedPlace> mergedPlaces) {
        String placeKey = PlaceKeyBuilder.buildNameKey(place.nameEn(), place.nameKo(), place.nameOriginal());
        boolean isUsedKey = mergedPlaces.stream().anyMatch(mergedPlace -> mergedPlace.placeKey().equals(placeKey));
        return isUsedKey ? PlaceKeyBuilder.buildNameKey(place.nameOriginal()) : placeKey;
    }

    // 처음 나온 순서 유지, 두 묶음에 걸치는 이름이 나오면 앞 묶음으로 합침
    private List<PlaceGroup> groupSimilarPlaces(int segmentCount, List<SegmentReading> readings) {
        List<PlaceGroup> placeGroups = new ArrayList<>();
        for (int index = 0; index < segmentCount; index++) {
            for (ExtractedPlace place : findReading(readings, index).places()) {
                if (isUnnamed(place) || AmbiguousPlaceRule.isAreaNameOnly(place)) {
                    continue;
                }
                List<PlaceGroup> sameGroups = placeGroups.stream()
                        .filter(group -> group.readPlaces.stream()
                                .anyMatch(readPlace -> SimilarPlaceNames.isSamePlace(readPlace, place)))
                        .toList();
                PlaceGroup placeGroup = sameGroups.isEmpty() ? new PlaceGroup() : sameGroups.get(0);
                if (sameGroups.isEmpty()) {
                    placeGroups.add(placeGroup);
                }
                sameGroups.stream().skip(1).forEach(otherGroup -> {
                    placeGroup.absorb(otherGroup);
                    placeGroups.remove(otherGroup);
                });
                placeGroup.add(place, index);
            }
        }
        return placeGroups;
    }

    // 읽기에 실패한 구간(null)은 빈 구간으로 유지
    private SegmentReading findReading(List<SegmentReading> readings, int index) {
        SegmentReading reading = readings.get(index);
        return reading == null ? new SegmentReading("", List.of(), List.of(), false) : reading;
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

    // 같은 장소로 읽힌 표기들과 등장 구간
    private static final class PlaceGroup {

        private final List<ExtractedPlace> readPlaces = new ArrayList<>();
        private final Set<Integer> segmentIndexes = new TreeSet<>();

        private void add(ExtractedPlace place, int segmentIndex) {
            readPlaces.add(place);
            segmentIndexes.add(segmentIndex);
        }

        private void absorb(PlaceGroup other) {
            readPlaces.addAll(other.readPlaces);
            segmentIndexes.addAll(other.segmentIndexes);
        }

        // 대표 표기: 확신도 높은 것 > 가장 여러 번 읽힌 이름 > 먼저 나온 것
        private ExtractedPlace selectRepresentative() {
            return readPlaces.stream()
                    .min(Comparator.<ExtractedPlace>comparingInt(this::rankConfidence)
                            .thenComparingLong(place -> -countSameName(place)))
                    .orElseThrow();
        }

        // HIGH 0, MID 1, LOW·없음 2
        private int rankConfidence(ExtractedPlace place) {
            if (place.confidence() == ExtractionConfidence.HIGH) {
                return 0;
            }
            return place.confidence() == ExtractionConfidence.MID ? 1 : 2;
        }

        private long countSameName(ExtractedPlace place) {
            return readPlaces.stream()
                    .filter(other -> Objects.equals(other.nameOriginal(), place.nameOriginal()))
                    .count();
        }
    }
}
