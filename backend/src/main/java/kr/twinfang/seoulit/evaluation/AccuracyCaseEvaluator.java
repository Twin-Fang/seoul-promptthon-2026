package kr.twinfang.seoulit.evaluation;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashSet;
import java.util.List;
import java.util.Objects;
import java.util.Set;
import java.util.stream.Stream;
import kr.twinfang.seoulit.evaluation.AccuracyCaseResult.ExtractionOutcome;
import kr.twinfang.seoulit.evaluation.AccuracyCaseResult.MatchOutcome;
import kr.twinfang.seoulit.evaluation.AccuracyCaseResult.PlaceResult;
import kr.twinfang.seoulit.evaluation.LabelledVideoCase.ExpectedPlace;

/**
 * 평가 캡션 1건 채점(순수 계산): 엔진 장소와 정답 장소 짝짓기 > 추출 판정 > 대조 판정
 * 짝짓기: 정규화한 이름이 같으면 우선, 아니면 포함 관계(긴 표기 우선), 한 장소는 한 번만 짝
 */
public final class AccuracyCaseEvaluator {

    // 이름이 완전히 같을 때 주는 가산점 (포함 관계 점수 = 겹친 글자 수보다 항상 큼)
    private static final int EXACT_NAME_SCORE_BONUS = 1000;
    // 포함 관계로 인정하는 최소 글자 수 (한 글자 표기의 우연한 일치 방지)
    private static final int MINIMUM_CONTAINED_NAME_LENGTH = 2;

    private AccuracyCaseEvaluator() {
    }

    public static AccuracyCaseResult evaluate(LabelledVideoCase labelledCase, List<EnginePlace> enginePlaces) {
        List<ExpectedPlace> expectedPlaces = labelledCase.expectedPlaces();
        List<NamePair> pairs = pairPlaces(expectedPlaces, enginePlaces);
        List<PlaceResult> placeResults = new ArrayList<>();
        Set<Integer> pairedEngineIndexes = new HashSet<>();
        for (int expectedIndex = 0; expectedIndex < expectedPlaces.size(); expectedIndex++) {
            ExpectedPlace expectedPlace = expectedPlaces.get(expectedIndex);
            EnginePlace pairedEnginePlace = null;
            for (NamePair pair : pairs) {
                if (pair.expectedIndex() == expectedIndex) {
                    pairedEnginePlace = enginePlaces.get(pair.engineIndex());
                    pairedEngineIndexes.add(pair.engineIndex());
                }
            }
            placeResults.add(judgeExpectedPlace(expectedPlace, pairedEnginePlace));
        }
        for (int engineIndex = 0; engineIndex < enginePlaces.size(); engineIndex++) {
            if (!pairedEngineIndexes.contains(engineIndex)) {
                EnginePlace unexpectedPlace = enginePlaces.get(engineIndex);
                placeResults.add(new PlaceResult(
                        null, unexpectedPlace.nameOriginal(), ExtractionOutcome.UNEXPECTED, null,
                        unexpectedPlace.matchedContentId(), unexpectedPlace.matchedTitle(), MatchOutcome.UNLABELLED));
            }
        }
        return new AccuracyCaseResult(
                labelledCase.caseId(), labelledCase.language(), labelledCase.caption(), false, null, placeResults);
    }

    /**
     * 엔진 호출이 실패한 캡션: 정답 장소 전부 놓친 것으로 채점 (선택 항목 제외)
     */
    public static AccuracyCaseResult evaluateEngineFailure(LabelledVideoCase labelledCase, String failureReason) {
        List<PlaceResult> placeResults = labelledCase.expectedPlaces().stream()
                .map(expectedPlace -> judgeExpectedPlace(expectedPlace, null))
                .toList();
        return new AccuracyCaseResult(
                labelledCase.caseId(), labelledCase.language(), labelledCase.caption(), true, failureReason,
                placeResults);
    }

    private static PlaceResult judgeExpectedPlace(ExpectedPlace expectedPlace, EnginePlace enginePlace) {
        boolean isFound = enginePlace != null;
        ExtractionOutcome extractionOutcome = expectedPlace.isOptional()
                ? ExtractionOutcome.OPTIONAL
                : isFound ? ExtractionOutcome.FOUND : ExtractionOutcome.MISSED;
        return new PlaceResult(
                expectedPlace.name(),
                isFound ? enginePlace.nameOriginal() : null,
                extractionOutcome,
                expectedPlace.isNotInOfficialData() ? null : expectedPlace.expectedOfficialTitleContains(),
                isFound ? enginePlace.matchedContentId() : null,
                isFound ? enginePlace.matchedTitle() : null,
                judgeMatch(expectedPlace, enginePlace));
    }

    private static MatchOutcome judgeMatch(ExpectedPlace expectedPlace, EnginePlace enginePlace) {
        if (expectedPlace.isOptional()) {
            return MatchOutcome.UNLABELLED;
        }
        boolean isMatched = enginePlace != null && enginePlace.isMatched();
        if (expectedPlace.isNotInOfficialData()) {
            // 놓친 지어낸 곳은 대조할 것이 없어 채점 제외
            if (enginePlace == null) {
                return MatchOutcome.UNLABELLED;
            }
            return isMatched ? MatchOutcome.FALSE_MATCH : MatchOutcome.CORRECT_UNVERIFIED;
        }
        if (!isMatched) {
            return MatchOutcome.MISSED_MATCH;
        }
        return expectedPlace.isExpectedOfficialEntry(enginePlace.matchedContentId(), enginePlace.matchedTitle())
                ? MatchOutcome.CORRECT_MATCH
                : MatchOutcome.WRONG_MATCH;
    }

    // 점수 높은 짝부터 확정 (정답·엔진 장소 모두 한 번씩만)
    private static List<NamePair> pairPlaces(List<ExpectedPlace> expectedPlaces, List<EnginePlace> enginePlaces) {
        List<NamePair> candidatePairs = new ArrayList<>();
        for (int expectedIndex = 0; expectedIndex < expectedPlaces.size(); expectedIndex++) {
            for (int engineIndex = 0; engineIndex < enginePlaces.size(); engineIndex++) {
                int score = scoreNameMatch(expectedPlaces.get(expectedIndex), enginePlaces.get(engineIndex));
                if (score > 0) {
                    candidatePairs.add(new NamePair(expectedIndex, engineIndex, score));
                }
            }
        }
        candidatePairs.sort(Comparator.comparingInt(NamePair::score).reversed());
        Set<Integer> usedExpectedIndexes = new HashSet<>();
        Set<Integer> usedEngineIndexes = new HashSet<>();
        List<NamePair> confirmedPairs = new ArrayList<>();
        for (NamePair candidatePair : candidatePairs) {
            if (!usedExpectedIndexes.contains(candidatePair.expectedIndex())
                    && !usedEngineIndexes.contains(candidatePair.engineIndex())) {
                usedExpectedIndexes.add(candidatePair.expectedIndex());
                usedEngineIndexes.add(candidatePair.engineIndex());
                confirmedPairs.add(candidatePair);
            }
        }
        return confirmedPairs;
    }

    // 0: 다른 곳, 같은 이름: 가산점 + 글자 수, 포함 관계: 겹친 글자 수
    static int scoreNameMatch(ExpectedPlace expectedPlace, EnginePlace enginePlace) {
        List<String> expectedNames = Stream.concat(Stream.of(expectedPlace.name()), expectedPlace.nameAliases().stream())
                .map(AccuracyCaseEvaluator::normalizeName)
                .filter(name -> !name.isEmpty())
                .toList();
        List<String> engineNames = Stream.of(enginePlace.nameOriginal(), enginePlace.nameKo(), enginePlace.nameEn())
                .filter(Objects::nonNull)
                .map(AccuracyCaseEvaluator::normalizeName)
                .filter(name -> !name.isEmpty())
                .toList();
        int bestScore = 0;
        for (String expectedName : expectedNames) {
            for (String engineName : engineNames) {
                if (expectedName.equals(engineName)) {
                    bestScore = Math.max(bestScore, EXACT_NAME_SCORE_BONUS + expectedName.length());
                } else if (isContained(expectedName, engineName)) {
                    bestScore = Math.max(bestScore, Math.min(expectedName.length(), engineName.length()));
                }
            }
        }
        return bestScore;
    }

    private static boolean isContained(String leftName, String rightName) {
        String shorterName = leftName.length() <= rightName.length() ? leftName : rightName;
        String longerName = leftName.length() <= rightName.length() ? rightName : leftName;
        return shorterName.length() >= MINIMUM_CONTAINED_NAME_LENGTH && longerName.contains(shorterName);
    }

    // 소문자 > 글자·숫자만 남김 (공백·문장부호·하이픈 차이 무시)
    static String normalizeName(String name) {
        return name == null ? "" : name.toLowerCase().replaceAll("[^\\p{L}\\p{N}]", "");
    }

    private record NamePair(int expectedIndex, int engineIndex, int score) {
    }
}
