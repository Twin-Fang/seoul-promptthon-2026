package kr.twinfang.seoulit.operator;

import com.fasterxml.jackson.databind.JsonNode;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;
import java.util.stream.Stream;
import java.util.stream.StreamSupport;
import kr.twinfang.seoulit.operator.OperatorResponses.BriefingSection;

/**
 * 브리핑 소제목 채우기: Claude 응답에서 빠진 소제목 > digest 집계 값으로 만든 문장
 * 근거 값이 없는 소제목은 채우지 않음
 */
final class BriefingSectionFiller {

    private static final int MAXIMUM_AREA_SENTENCE_COUNT = 2;

    private BriefingSectionFiller() {
    }

    /**
     * 있는 섹션 + 빠진 소제목의 집계 문장 (표시 순서는 topic 정의 순서)
     */
    static List<BriefingSection> fillMissingSections(List<BriefingSection> sections, JsonNode digest) {
        Map<String, BriefingSection> sectionByTopic = sections.stream()
                .collect(Collectors.toMap(BriefingSection::topic, Function.identity()));
        return Arrays.stream(BriefingTopic.values())
                .map(topic -> sectionByTopic.getOrDefault(
                        topic.name(), new BriefingSection(topic.name(), createSentences(topic, digest))))
                .filter(section -> !section.sentences().isEmpty())
                .toList();
    }

    private static List<String> createSentences(BriefingTopic topic, JsonNode digest) {
        return switch (topic) {
            case POPULAR_PLACE -> createPopularPlaceSentences(digest.path("popularPlaces").path(0));
            case TRENDING_AREA -> createTrendingAreaSentences(digest);
            case VIDEO_LANGUAGE -> createVideoLanguageSentences(digest.path("videoCountByLanguage"));
            case VISIT_SEOUL_GAP -> createVisitSeoulGapSentences(digest.path("todoCountByKind"));
        };
    }

    private static List<String> createPopularPlaceSentences(JsonNode topPlace) {
        if (topPlace.isMissingNode()) {
            return List.of();
        }
        return List.of("가장 많이 나온 장소는 %s입니다. 영상 %d개에 나왔습니다."
                .formatted(topPlace.path("name").asText(), topPlace.path("videoCount").asInt()));
    }

    // 지역 자료를 못 불러왔으면 "없다"고 말하지 않고 비움
    private static List<String> createTrendingAreaSentences(JsonNode digest) {
        if (!digest.path("isAreaDataAvailable").asBoolean()) {
            return List.of();
        }
        JsonNode trendingAreas = digest.path("trendingAreas");
        if (trendingAreas.isEmpty()) {
            return List.of("최근 4주에 크게 늘거나 새로 등장한 지역은 없습니다.");
        }
        return StreamSupport.stream(trendingAreas.spliterator(), false)
                .limit(MAXIMUM_AREA_SENTENCE_COUNT)
                .map(BriefingSectionFiller::createTrendingAreaSentence)
                .toList();
    }

    // 이전 4주 0 = 새로 등장, 아니면 급상승
    private static String createTrendingAreaSentence(JsonNode area) {
        String areaName = area.path("name").asText();
        int recentVideoCount = area.path("recentVideoCount").asInt();
        int previousVideoCount = area.path("previousVideoCount").asInt();
        return previousVideoCount == 0
                ? "%s 영상이 최근 4주에 %d개 새로 나왔습니다.".formatted(areaName, recentVideoCount)
                : "%s 영상이 이전 4주 %d개에서 최근 4주 %d개로 늘었습니다."
                        .formatted(areaName, previousVideoCount, recentVideoCount);
    }

    private static List<String> createVideoLanguageSentences(JsonNode videoCountByLanguage) {
        return streamCounts(videoCountByLanguage)
                .max(Map.Entry.comparingByValue())
                .map(topLanguage -> "%s 영상이 %d개로 가장 많습니다.".formatted(topLanguage.getKey(), topLanguage.getValue()))
                .stream()
                .toList();
    }

    // 할 일 종류별 건수 (0건 제외)
    private static List<String> createVisitSeoulGapSentences(JsonNode todoCountByKind) {
        String todoCounts = streamCounts(todoCountByKind)
                .filter(todoCount -> todoCount.getValue() > 0)
                .map(todoCount -> "%s %d건".formatted(todoCount.getKey(), todoCount.getValue()))
                .collect(Collectors.joining(", "));
        return todoCounts.isEmpty() ? List.of() : List.of("비짓서울에 보완할 일은 " + todoCounts + "입니다.");
    }

    private static Stream<Map.Entry<String, Integer>> streamCounts(JsonNode countByName) {
        List<Map.Entry<String, Integer>> counts = new ArrayList<>();
        countByName.fields().forEachRemaining(count -> counts.add(Map.entry(count.getKey(), count.getValue().asInt())));
        return counts.stream();
    }
}
