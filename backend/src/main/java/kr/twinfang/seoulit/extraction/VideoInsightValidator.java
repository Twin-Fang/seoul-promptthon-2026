package kr.twinfang.seoulit.extraction;

import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;
import kr.twinfang.seoulit.common.OutputTextCleaner;
import kr.twinfang.seoulit.extraction.VideoInsight.FoodMention;
import org.springframework.stereotype.Component;

/**
 * S2 요약 정보 검증: URL·HTML 제거(OutputTextCleaner), 빈 값·중복 제외, 개수·길이 제한
 * 제한 5개: summary 120자, themes 5개, hashtags 10개, foods 8개, tips 3개
 */
@Component
public class VideoInsightValidator {

    public static final int MAXIMUM_SUMMARY_LENGTH = 120;
    public static final int MAXIMUM_THEME_COUNT = 5;
    public static final int MAXIMUM_HASHTAG_COUNT = 10;
    public static final int MAXIMUM_FOOD_COUNT = 8;
    public static final int MAXIMUM_TIP_COUNT = 3;
    private static final int MAXIMUM_THEME_LENGTH = 40;
    private static final int MAXIMUM_HASHTAG_LENGTH = 40;
    private static final int MAXIMUM_FOOD_NAME_LENGTH = 60;
    private static final int MAXIMUM_TIP_LENGTH = 120;
    private static final String HASHTAG_PREFIX = "#";

    /**
     * 요약 정보 정리 (구조가 비었으면 빈 요약 정보, summary가 비면 null)
     */
    public VideoInsight validateInsight(VideoInsight videoInsight) {
        if (videoInsight == null) {
            return VideoInsight.createEmpty();
        }
        String summary = OutputTextCleaner.cleanAtWordBoundary(videoInsight.summary(), MAXIMUM_SUMMARY_LENGTH);
        return new VideoInsight(
                summary.isEmpty() ? null : summary,
                cleanTexts(videoInsight.themes(), MAXIMUM_THEME_LENGTH, MAXIMUM_THEME_COUNT, false),
                cleanTexts(videoInsight.hashtags(), MAXIMUM_HASHTAG_LENGTH, MAXIMUM_HASHTAG_COUNT, true),
                cleanFoods(videoInsight.foods()),
                cleanTexts(videoInsight.tips(), MAXIMUM_TIP_LENGTH, MAXIMUM_TIP_COUNT, false));
    }

    // 정리 > 빈 값 제외 > 대소문자 무시 중복 제외 > 개수 제한 (해시태그는 공백 제거 후 # 보장)
    private List<String> cleanTexts(List<String> rawTexts, int maximumLength, int maximumCount, boolean isHashtag) {
        if (rawTexts == null) {
            return List.of();
        }
        List<String> cleanedTexts = new ArrayList<>();
        Set<String> seenTexts = new LinkedHashSet<>();
        for (String rawText : rawTexts) {
            if (cleanedTexts.size() >= maximumCount) {
                break;
            }
            String cleanedText = OutputTextCleaner.clean(rawText, maximumLength);
            if (isHashtag) {
                cleanedText = normalizeHashtag(cleanedText);
            }
            if (!cleanedText.isEmpty() && seenTexts.add(cleanedText.toLowerCase())) {
                cleanedTexts.add(cleanedText);
            }
        }
        return cleanedTexts;
    }

    private String normalizeHashtag(String cleanedText) {
        String compactText = cleanedText.replace(" ", "");
        if (compactText.isEmpty() || compactText.equals(HASHTAG_PREFIX)) {
            return "";
        }
        return compactText.startsWith(HASHTAG_PREFIX) ? compactText : HASHTAG_PREFIX + compactText;
    }

    private List<FoodMention> cleanFoods(List<FoodMention> rawFoods) {
        if (rawFoods == null) {
            return List.of();
        }
        List<FoodMention> cleanedFoods = new ArrayList<>();
        Set<String> seenFoodNames = new LinkedHashSet<>();
        for (FoodMention rawFood : rawFoods) {
            if (cleanedFoods.size() >= MAXIMUM_FOOD_COUNT) {
                break;
            }
            if (rawFood == null) {
                continue;
            }
            String foodName = OutputTextCleaner.clean(rawFood.name(), MAXIMUM_FOOD_NAME_LENGTH);
            if (foodName.isEmpty() || !seenFoodNames.add(foodName.toLowerCase())) {
                continue;
            }
            String placeName = OutputTextCleaner.clean(rawFood.placeName(), ExtractedPlaceValidator.MAXIMUM_NAME_LENGTH);
            cleanedFoods.add(new FoodMention(foodName, placeName.isEmpty() ? null : placeName));
        }
        return cleanedFoods;
    }
}
