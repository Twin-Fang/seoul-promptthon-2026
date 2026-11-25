package kr.twinfang.seoulit.calllog;

import lombok.Getter;
import lombok.RequiredArgsConstructor;

/**
 * 엔진 단계 S1~S7 > 화면 표시 이름(영어 고정)
 */
@Getter
@RequiredArgsConstructor
public enum PipelineStep {
    S1("Collect video text"),
    S2("Extract places (Claude, no tools)"),
    S3("Search official data (MCP)"),
    S4("Judge matches (Claude, no tools)"),
    S5("Fetch official details (MCP)"),
    S6("Attach realtime congestion (citydata)"),
    S7("Summarize weekly report (Claude, no tools)");

    private final String label;
}
