package kr.twinfang.seoulit.timeline;

/**
 * 타임라인 분석 요청: YouTube 쇼츠 링크, 표시 언어(en 또는 ko, 비우면 en)
 */
public record TimelineRequest(String url, String uiLanguage) {
}
