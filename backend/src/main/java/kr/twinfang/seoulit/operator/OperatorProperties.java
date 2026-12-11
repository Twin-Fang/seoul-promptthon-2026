package kr.twinfang.seoulit.operator;

import org.springframework.boot.context.properties.ConfigurationProperties;

/**
 * 재단 운영자 화면 설정: `seoulit.operator.*`
 * 급상승 = 이전 4주 영상 risingMinimumVideoCount개 이상, 최근 4주 6개 이상 · 2주 이상에 분포, 최근 4주가 이전 4주의 risingMultiple배 이상
 * (이전 4주가 0이면 급상승이 아니라 "새로 등장")
 */
@ConfigurationProperties(prefix = "seoulit.operator")
public record OperatorProperties(int risingMinimumVideoCount, double risingMultiple) {
}
