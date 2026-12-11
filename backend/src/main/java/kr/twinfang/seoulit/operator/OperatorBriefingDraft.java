package kr.twinfang.seoulit.operator;

import java.util.List;

/**
 * Claude 브리핑 출력 형식 (스키마 밖 키·문자열 아닌 값은 SDK 파싱 단계에서 거부)
 */
public record OperatorBriefingDraft(String summary, List<String> highlights, List<String> priorities) {
}
