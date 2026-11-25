package kr.twinfang.seoulit.dashboard;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.within;

import kr.twinfang.seoulit.config.SeoulitProperties;
import org.junit.jupiter.api.Test;

class InterestScoreCalculatorTest {

    private final InterestScoreCalculator interestScoreCalculator = new InterestScoreCalculator(new SeoulitProperties(
            null, null, null, null, null, new SeoulitProperties.InterestScore(1.0, 0.5, 0.5, 3.0), null));

    @Test
    void calculatesScoreFromPublicMetrics() {
        double expectedScore = Math.log(1 + 120_000) + 0.5 * Math.log(1 + 8_000) + 0.5 * Math.log(1 + 300);

        assertThat(interestScoreCalculator.calculateVideoScore(120_000L, 8_000L, 300L, false))
                .isCloseTo(expectedScore, within(1e-9));
    }

    @Test
    void addsBonusForTravelerSubmittedVideo() {
        double collectedScore = interestScoreCalculator.calculateVideoScore(1_000L, 10L, 1L, false);
        double submittedScore = interestScoreCalculator.calculateVideoScore(1_000L, 10L, 1L, true);

        assertThat(submittedScore - collectedScore).isCloseTo(3.0, within(1e-9));
    }

    @Test
    void treatsMissingOrNegativeMetricsAsZero() {
        assertThat(interestScoreCalculator.calculateVideoScore(null, null, null, false)).isZero();
        assertThat(interestScoreCalculator.calculateVideoScore(-5L, 0L, null, true)).isEqualTo(3.0);
    }

    @Test
    void describesFormulaWithCurrentWeights() {
        assertThat(interestScoreCalculator.describeFormula())
                .isEqualTo("ln(1+조회수) + 0.5·ln(1+좋아요) + 0.5·ln(1+댓글) + 3.0 (여행자 제출)");
    }
}
