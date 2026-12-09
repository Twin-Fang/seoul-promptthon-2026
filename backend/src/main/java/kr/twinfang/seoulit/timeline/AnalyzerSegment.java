package kr.twinfang.seoulit.timeline;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;

/**
 * 분석 서버가 돌려준 구간 1건: 시작·끝(초), 그 구간에 들린 말, 대표 화면(JPEG base64)
 */
@JsonIgnoreProperties(ignoreUnknown = true)
public record AnalyzerSegment(double startSeconds, double endSeconds, String speechText, String imageBase64) {
}
