package kr.twinfang.seoulit.dashboard;

import com.fasterxml.jackson.annotation.JsonPropertyDescription;
import java.util.List;

/**
 * S7 출력 (Claude 구조화 출력 형태): 한국어 요약 3~5줄
 */
public record ReportSummary(
        @JsonPropertyDescription("3 to 5 Korean sentences, one sentence per item") List<String> summaryLines) {
}
