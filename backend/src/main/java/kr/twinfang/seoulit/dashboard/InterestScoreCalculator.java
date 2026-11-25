package kr.twinfang.seoulit.dashboard;

import java.util.Locale;
import kr.twinfang.seoulit.config.SeoulitProperties;
import org.springframework.stereotype.Component;

/**
 * 관심점수 계산 (영상 1개당): ln(1+조회수) + 0.5·ln(1+좋아요) + 0.5·ln(1+댓글) + 여행자 제출 3.0
 * 가중치는 application.yml `seoulit.interest-score`
 */
@Component
public class InterestScoreCalculator {

    private static final double UNIT_WEIGHT = 1.0;

    private final SeoulitProperties.InterestScore interestScoreWeights;

    public InterestScoreCalculator(SeoulitProperties seoulitProperties) {
        this.interestScoreWeights = seoulitProperties.interestScore();
    }

    /**
     * 영상 1개의 점수 (지표가 없거나 음수면 0으로 계산)
     */
    public double calculateVideoScore(
            Long viewCount, Long likeCount, Long commentCount, boolean isSubmittedByTraveler) {
        double metricScore = interestScoreWeights.viewWeight() * calculateLogScore(viewCount)
                + interestScoreWeights.likeWeight() * calculateLogScore(likeCount)
                + interestScoreWeights.commentWeight() * calculateLogScore(commentCount);
        return metricScore + (isSubmittedByTraveler ? interestScoreWeights.travelerSubmittedBonus() : 0.0);
    }

    /**
     * 화면에 공개하는 계산식 문자열 (현재 가중치 반영)
     */
    public String describeFormula() {
        return "%sln(1+조회수) + %sln(1+좋아요) + %sln(1+댓글) + %s (여행자 제출)".formatted(
                formatWeightPrefix(interestScoreWeights.viewWeight()),
                formatWeightPrefix(interestScoreWeights.likeWeight()),
                formatWeightPrefix(interestScoreWeights.commentWeight()),
                formatNumber(interestScoreWeights.travelerSubmittedBonus()));
    }

    private double calculateLogScore(Long metricCount) {
        return metricCount == null || metricCount <= 0 ? 0.0 : Math.log1p(metricCount);
    }

    // 가중치 1.0은 생략, 그 외는 "0.5·" 형태
    private String formatWeightPrefix(double weight) {
        return weight == UNIT_WEIGHT ? "" : formatNumber(weight) + "·";
    }

    private String formatNumber(double number) {
        return String.format(Locale.ROOT, "%.1f", number);
    }
}
