package kr.twinfang.seoulit.profile;

import java.util.ArrayList;
import java.util.Arrays;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.function.Function;
import java.util.stream.Collectors;
import java.util.stream.Stream;

/**
 * 익명 프로필 집계: 항목별 값의 건수, 5건 미만 값은 숨김 (소수 집단 식별 방지)
 * 항목끼리 교차 집계는 하지 않음
 */
public final class ProfileStatisticsCalculator {

    static final int MINIMUM_GROUP_SIZE = 5;

    private ProfileStatisticsCalculator() {
    }

    public static ProfileStatisticsResponse calculate(List<AnonymousProfile> profiles) {
        List<ProfileStatisticsResponse.Group> groups = new ArrayList<>();
        groups.addAll(countGroups(profiles, "countryCode", profile -> Stream.of(profile.getCountryCode())));
        groups.addAll(countGroups(profiles, "ageGroup", profile -> Stream.of(profile.getAgeGroup())));
        groups.addAll(countGroups(profiles, "gender", profile -> Stream.of(profile.getGender())));
        groups.addAll(countGroups(profiles, "interest", profile -> splitList(profile.getInterests())));
        groups.addAll(countGroups(profiles, "condition", profile -> splitList(profile.getConditions())));
        return new ProfileStatisticsResponse(profiles.size(), MINIMUM_GROUP_SIZE, groups);
    }

    // 건수 많은 순
    private static List<ProfileStatisticsResponse.Group> countGroups(List<AnonymousProfile> profiles,
            String dimension, Function<AnonymousProfile, Stream<String>> toValues) {
        Map<String, Long> countByValue = profiles.stream()
                .flatMap(toValues)
                .filter(Objects::nonNull)
                .collect(Collectors.groupingBy(Function.identity(), Collectors.counting()));
        return countByValue.entrySet().stream()
                .filter(entry -> entry.getValue() >= MINIMUM_GROUP_SIZE)
                .sorted(Map.Entry.<String, Long>comparingByValue(Comparator.reverseOrder())
                        .thenComparing(Map.Entry.comparingByKey()))
                .map(entry -> new ProfileStatisticsResponse.Group(dimension, entry.getKey(), entry.getValue()))
                .toList();
    }

    private static Stream<String> splitList(String joinedValues) {
        return joinedValues == null
                ? Stream.empty()
                : Arrays.stream(joinedValues.split(AnonymousProfileService.LIST_DELIMITER));
    }
}
