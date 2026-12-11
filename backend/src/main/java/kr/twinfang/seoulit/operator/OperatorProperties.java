package kr.twinfang.seoulit.operator;

import org.springframework.boot.context.properties.ConfigurationProperties;

/**
 * 재단 운영자 화면 설정: `seoulit.operator.*`
 * 떠오르는 곳 = 최근 8주 영상 risingMinimumVideoCount개 이상 그리고 최근 4주 영상이 그 앞 4주의 risingMultiple배 이상
 */
@ConfigurationProperties(prefix = "seoulit.operator")
public record OperatorProperties(int risingMinimumVideoCount, double risingMultiple) {
}
