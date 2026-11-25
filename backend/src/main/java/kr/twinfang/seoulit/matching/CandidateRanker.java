package kr.twinfang.seoulit.matching;

import java.util.Arrays;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.stream.Stream;
import kr.twinfang.seoulit.extraction.ExtractedPlace;
import kr.twinfang.seoulit.visitseoul.OfficialCandidate;
import org.springframework.stereotype.Component;

/**
 * 검색 후보 정렬: 장소 이름과 후보 제목의 닮은 정도로 점수 > 상위 5건
 * 검색 결과가 제목순 20건이라 이름이 같은 후보가 뒤에 묻히는 것 방지
 */
@Component
public class CandidateRanker {

    public static final int MAXIMUM_CANDIDATE_COUNT = 5;
    // 이 점수 이상이면 "이름이 닮은 후보"로 보고 재검색을 멈춤
    public static final double STRONG_SIMILARITY_SCORE = 60.0;
    private static final double EXACT_MATCH_SCORE = 100.0;
    private static final double CONTAINMENT_BASE_SCORE = 60.0;
    // 포함 관계일 때 길이가 비슷할수록 더하는 점수 (최대 30)
    private static final double CONTAINMENT_LENGTH_BONUS = 30.0;
    private static final double TOKEN_OVERLAP_MAXIMUM_SCORE = 40.0;
    private static final int MINIMUM_TOKEN_LENGTH = 3;
    private static final int MINIMUM_CONTAINMENT_LENGTH = 2;
    // 언어판 접두사 길이: ENP031927 > 031927
    private static final int CONTENT_ID_LANGUAGE_PREFIX_LENGTH = 3;

    /**
     * 후보 정렬 (같은 장소의 언어판 중복 제거 > 점수순 > 상위 5건)
     */
    public List<OfficialCandidate> rankCandidates(ExtractedPlace extractedPlace, List<OfficialCandidate> candidates) {
        Map<String, OfficialCandidate> candidateByBaseId = new LinkedHashMap<>();
        candidates.forEach(candidate -> candidateByBaseId.putIfAbsent(toBaseId(candidate.contentId()), candidate));
        return candidateByBaseId.values().stream()
                .sorted(Comparator.comparingDouble(
                                (OfficialCandidate candidate) -> calculateSimilarityScore(extractedPlace, candidate))
                        .reversed())
                .limit(MAXIMUM_CANDIDATE_COUNT)
                .toList();
    }

    public boolean hasStrongCandidate(ExtractedPlace extractedPlace, List<OfficialCandidate> candidates) {
        return candidates.stream()
                .anyMatch(candidate ->
                        calculateSimilarityScore(extractedPlace, candidate) >= STRONG_SIMILARITY_SCORE);
    }

    /**
     * 장소 이름 3개(원문, 한국어, 영어) 중 후보 제목과 가장 닮은 점수 (0~100)
     */
    public double calculateSimilarityScore(ExtractedPlace extractedPlace, OfficialCandidate candidate) {
        return Stream.of(extractedPlace.nameOriginal(), extractedPlace.nameKo(), extractedPlace.nameEn())
                .filter(Objects::nonNull)
                .filter(placeName -> !placeName.isBlank())
                .mapToDouble(placeName -> calculateNameSimilarity(placeName, candidate.title()))
                .max()
                .orElse(0.0);
    }

    // 같음 100 / 한쪽이 다른 쪽을 포함 60~90 / 단어 겹침 0~40
    double calculateNameSimilarity(String placeName, String candidateTitle) {
        String normalizedName = normalize(placeName);
        String normalizedTitle = normalize(candidateTitle);
        if (normalizedName.isEmpty() || normalizedTitle.isEmpty()) {
            return 0.0;
        }
        if (normalizedName.equals(normalizedTitle)) {
            return EXACT_MATCH_SCORE;
        }
        String shorterText = normalizedName.length() <= normalizedTitle.length() ? normalizedName : normalizedTitle;
        String longerText = shorterText.equals(normalizedName) ? normalizedTitle : normalizedName;
        if (shorterText.length() >= MINIMUM_CONTAINMENT_LENGTH && longerText.contains(shorterText)) {
            return CONTAINMENT_BASE_SCORE
                    + CONTAINMENT_LENGTH_BONUS * shorterText.length() / longerText.length();
        }
        return calculateTokenOverlapScore(placeName, normalizedTitle);
    }

    private double calculateTokenOverlapScore(String placeName, String normalizedTitle) {
        List<String> nameTokens = Arrays.stream(placeName.split("\\s+"))
                .map(this::normalize)
                .filter(token -> token.length() >= MINIMUM_TOKEN_LENGTH)
                .toList();
        if (nameTokens.isEmpty()) {
            return 0.0;
        }
        long matchedTokenCount = nameTokens.stream().filter(normalizedTitle::contains).count();
        return TOKEN_OVERLAP_MAXIMUM_SCORE * matchedTokenCount / nameTokens.size();
    }

    // 소문자로 바꾸고 글자·숫자만 남김
    private String normalize(String text) {
        return text == null ? "" : text.toLowerCase().replaceAll("[^\\p{L}\\p{N}]", "");
    }

    private String toBaseId(String contentId) {
        return contentId.length() > CONTENT_ID_LANGUAGE_PREFIX_LENGTH
                ? contentId.substring(CONTENT_ID_LANGUAGE_PREFIX_LENGTH)
                : contentId;
    }
}
