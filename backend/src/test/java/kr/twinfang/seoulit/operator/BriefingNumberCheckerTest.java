package kr.twinfang.seoulit.operator;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.Set;
import org.junit.jupiter.api.Test;

/**
 * 환각 숫자 검사: 문장 안 숫자 토큰이 digest 숫자 집합에 있어야 통과
 */
class BriefingNumberCheckerTest {

    @Test
    void extractsNumbersWithoutCommasAndPercentSigns() {
        Set<String> numbers = BriefingNumberChecker.extractNumberTokens("조회 2,310,000 · 비율 14.50% · 배수 2.8");

        assertThat(numbers).contains("2310000", "14.5", "2.8");
    }

    @Test
    void acceptsSentenceWhoseNumbersAreAllInDigest() {
        Set<String> digestNumbers = BriefingNumberChecker.extractNumberTokens("{\"videoCount\":31,\"shortsRate\":14.5}");

        assertThat(BriefingNumberChecker.findUnknownNumbers("익선동 쇼츠 비율 14.5%, 영상 31건", digestNumbers)).isEmpty();
    }

    @Test
    void reportsNumberMissingFromDigest() {
        Set<String> digestNumbers = BriefingNumberChecker.extractNumberTokens("{\"videoCount\":31}");

        assertThat(BriefingNumberChecker.findUnknownNumbers("영상 32건, 31건", digestNumbers)).containsExactly("32");
    }

    @Test
    void ignoresLeadingOrdinalNumber() {
        Set<String> digestNumbers = BriefingNumberChecker.extractNumberTokens("{\"videoCount\":31}");

        assertThat(BriefingNumberChecker.findUnknownNumbers("1. 영상 31건 확인한다", digestNumbers)).isEmpty();
    }

    @Test
    void acceptsViewCountWrittenInTenThousandUnit() {
        Set<String> digestNumbers = BriefingNumberChecker.extractNumberTokens("{\"viewCount\":2310000}");

        assertThat(BriefingNumberChecker.findUnknownNumbers("조회 231만", digestNumbers)).isEmpty();
    }
}
