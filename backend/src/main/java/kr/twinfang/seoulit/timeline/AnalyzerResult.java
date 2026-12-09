package kr.twinfang.seoulit.timeline;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import java.util.List;

/**
 * 분석 서버 응답: 영상 ID, 제목, 길이(초), 시각 순 구간 목록
 */
@JsonIgnoreProperties(ignoreUnknown = true)
public record AnalyzerResult(String videoId, String title, double durationSeconds, List<AnalyzerSegment> segments) {
}
