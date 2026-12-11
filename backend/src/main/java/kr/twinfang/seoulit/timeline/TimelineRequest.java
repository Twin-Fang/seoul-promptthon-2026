package kr.twinfang.seoulit.timeline;

/**
 * 타임라인 분석 요청: YouTube 쇼츠 링크, 표시 언어(ko, en, ja, zh-CN, zh-TW, es, fr, de, ru 중 하나, 비우면 en)
 */
public record TimelineRequest(String url, String uiLanguage) {
}
