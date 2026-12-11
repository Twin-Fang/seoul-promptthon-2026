package kr.twinfang.seoulit.timeline;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;
import java.util.stream.IntStream;
import java.util.stream.Stream;
import kr.twinfang.seoulit.analysis.PlaceKeyBuilder;
import kr.twinfang.seoulit.common.OutputTextCleaner;
import kr.twinfang.seoulit.extraction.ExtractedPlace;
import kr.twinfang.seoulit.extraction.ExtractedPlaceValidator;
import kr.twinfang.seoulit.extraction.ExtractionConfidence;
import kr.twinfang.seoulit.timeline.MergedTimeline.MergedPlace;
import org.springframework.stereotype.Component;

/**
 * 타임라인 장소를 기존 장소 카드에 합치기: 이름 키 비교 > 새 장소만 남김 > 장면·등장 구간을 카드 ID로 변환
 */
@Component
public class TimelinePlaceMerger {

    /**
     * 기존 장소 카드 1장 (names: 정리 전 이름 후보, officialBaseId: 미확인이면 null)
     */
    public record ExistingPlace(Long placeMentionId, List<String> names, String officialBaseId) {
    }

    /**
     * 이름 비교 결과 (existingIdByKey: 타임라인 장소 키 > 기존 카드 ID, newPlaces: 대조가 필요한 새 장소)
     */
    public record NameMatch(Map<String, Long> existingIdByKey, List<MergedPlace> newPlaces) {
    }

    public NameMatch matchByName(MergedTimeline timeline, List<ExistingPlace> existingPlaces) {
        Map<String, Long> existingIdByName = new HashMap<>();
        existingPlaces.forEach(existingPlace -> normalize(existingPlace.names().stream())
                .forEach(name -> existingIdByName.putIfAbsent(name, existingPlace.placeMentionId())));
        Map<String, Long> existingIdByKey = new LinkedHashMap<>();
        List<MergedPlace> newPlaces = new ArrayList<>();
        for (MergedPlace mergedPlace : timeline.places()) {
            ExtractedPlace place = mergedPlace.extractedPlace();
            Long existingId = normalize(Stream.of(place.nameOriginal(), place.nameKo(), place.nameEn()))
                    .stream()
                    .map(existingIdByName::get)
                    .filter(id -> id != null)
                    .findFirst()
                    .orElse(null);
            if (existingId != null) {
                existingIdByKey.put(mergedPlace.placeKey(), existingId);
                continue;
            }
            ExtractedPlace cleanedPlace = clean(place);
            if (cleanedPlace != null) {
                newPlaces.add(new MergedPlace(mergedPlace.placeKey(), cleanedPlace, mergedPlace.appearances()));
            }
        }
        return new NameMatch(existingIdByKey, newPlaces);
    }

    /**
     * 합친 타임라인 + 장소 키별 카드 ID + 장면별 캡처 경로 > 저장·응답 형태 (같은 카드로 모인 구간은 합쳐 시각 순)
     */
    public VideoTimeline buildTimeline(
            MergedTimeline timeline, Map<String, Long> placeMentionIdByKey, Set<Long> newPlaceMentionIds,
            double durationSeconds, List<String> sceneImageUrls) {
        Map<Long, List<TimeRange>> appearancesById = new LinkedHashMap<>();
        timeline.places().forEach(place -> {
            Long placeMentionId = placeMentionIdByKey.get(place.placeKey());
            if (placeMentionId != null) {
                appearancesById.computeIfAbsent(placeMentionId, id -> new ArrayList<>()).addAll(place.appearances());
            }
        });
        List<VideoTimeline.PlaceAppearance> placeAppearances = appearancesById.entrySet().stream()
                .map(entry -> new VideoTimeline.PlaceAppearance(
                        entry.getKey(),
                        entry.getValue().stream()
                                .distinct()
                                .sorted(Comparator.comparingDouble(TimeRange::startSeconds))
                                .toList(),
                        newPlaceMentionIds.contains(entry.getKey())))
                .toList();
        List<VideoTimeline.Scene> scenes = IntStream.range(0, timeline.segments().size())
                .mapToObj(sceneIndex -> toScene(
                        timeline.segments().get(sceneIndex), placeMentionIdByKey, sceneImageUrls.get(sceneIndex)))
                .toList();
        return new VideoTimeline(durationSeconds, scenes, placeAppearances);
    }

    private VideoTimeline.Scene toScene(
            MergedTimeline.MergedSegment segment, Map<String, Long> placeMentionIdByKey, String imageUrl) {
        return new VideoTimeline.Scene(
                segment.startSeconds(), segment.endSeconds(), segment.speechText(), segment.seenSummary(),
                segment.visibleTexts(),
                segment.placeKeys().stream()
                        .map(placeMentionIdByKey::get)
                        .filter(id -> id != null)
                        .distinct()
                        .toList(),
                segment.imageBase64(), imageUrl);
    }

    private Set<String> normalize(Stream<String> names) {
        return names.map(PlaceKeyBuilder::normalizeName)
                .filter(name -> !name.isEmpty())
                .collect(Collectors.toSet());
    }

    // 저장 전 값 정리 (타임라인 판독은 S2 검증을 거치지 않음): 길이 제한, 빈 근거는 이름으로 (분류 없으면 null)
    private ExtractedPlace clean(ExtractedPlace place) {
        if (place.category() == null) {
            return null;
        }
        String nameKo = cleanName(place.nameKo());
        String nameEn = cleanName(place.nameEn());
        String nameOriginal = Stream.of(cleanName(place.nameOriginal()), nameKo, nameEn)
                .filter(name -> !name.isEmpty())
                .findFirst()
                .orElse("");
        if (nameOriginal.isEmpty()) {
            return null;
        }
        String evidence = OutputTextCleaner.cleanAtWordBoundary(
                place.evidence(), ExtractedPlaceValidator.MAXIMUM_EVIDENCE_LENGTH);
        return new ExtractedPlace(
                nameOriginal, nameKo, nameEn, place.category(), cleanName(place.areaHint()),
                evidence.isEmpty() ? nameOriginal : evidence,
                place.confidence() == null ? ExtractionConfidence.LOW : place.confidence(),
                place.evidenceSource(), cleanName(place.areaHintKo()));
    }

    private String cleanName(String name) {
        return OutputTextCleaner.clean(name, ExtractedPlaceValidator.MAXIMUM_NAME_LENGTH);
    }
}
