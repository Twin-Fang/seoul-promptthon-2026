package kr.twinfang.seoulit.analysis;

/**
 * 영상 분석 요청 (url과 captionText 중 하나 이상, uiLanguage: en 또는 ko)
 */
public record AnalysisRequest(String url, String captionText, String uiLanguage) {
}
