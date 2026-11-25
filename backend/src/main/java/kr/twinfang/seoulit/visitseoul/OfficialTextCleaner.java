package kr.twinfang.seoulit.visitseoul;

import java.util.regex.Pattern;

/**
 * 재단 원문 표시용 정리 (강조 별표 제거 > 반복 공백 1칸 > 쉼표 앞 공백 제거, 줄바꿈 유지)
 * 내용은 바꾸지 않고 서식 흔적만 정리
 */
final class OfficialTextCleaner {

    // *Closed Sundays*, **휴무** > 안쪽 글자만
    private static final Pattern EMPHASIS_PATTERN = Pattern.compile("\\*{1,3}([^*\\n]+?)\\*{1,3}");
    // 줄바꿈을 뺀 공백 (탭, 줄바꿈 없는 공백 포함)
    private static final Pattern REPEATED_SPACE_PATTERN = Pattern.compile("[ \\t\\u00A0]+");
    private static final Pattern SPACE_BEFORE_COMMA_PATTERN = Pattern.compile(" +,");
    private static final Pattern SPACE_AROUND_LINE_BREAK_PATTERN = Pattern.compile(" *\\R *");

    private OfficialTextCleaner() {
    }

    /**
     * 정리된 원문 (null이면 null)
     */
    static String clean(String officialText) {
        if (officialText == null) {
            return null;
        }
        String withoutEmphasis = EMPHASIS_PATTERN.matcher(officialText).replaceAll("$1");
        String withSingleSpaces = REPEATED_SPACE_PATTERN.matcher(withoutEmphasis).replaceAll(" ");
        String withTightCommas = SPACE_BEFORE_COMMA_PATTERN.matcher(withSingleSpaces).replaceAll(",");
        return SPACE_AROUND_LINE_BREAK_PATTERN.matcher(withTightCommas).replaceAll("\n").strip();
    }
}
