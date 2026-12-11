package kr.twinfang.seoulit.operator;

import java.util.List;

/**
 * Claude 브리핑 출력 형식: 한 줄 결론 + 소제목(topic) 섹션 목록 (스키마 밖 키·문자열 아닌 값은 SDK 파싱 단계에서 거부)
 * topic 값 4개: POPULAR_PLACE, TRENDING_AREA, VIDEO_LANGUAGE, VISIT_SEOUL_GAP (모르는 값 검증은 서비스에서)
 */
public record OperatorBriefingDraft(String summary, List<Section> sections) {

    public record Section(String topic, List<String> sentences) {
    }
}
