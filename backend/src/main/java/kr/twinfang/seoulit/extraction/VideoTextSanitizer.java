package kr.twinfang.seoulit.extraction;

import java.util.regex.Pattern;
import org.springframework.stereotype.Component;

/**
 * 영상 텍스트 정리(S2 입력): 제어문자 제거 > 구분 태그 무력화 > 4,000자 자르기 > <video_text>로 감싸기
 */
@Component
public class VideoTextSanitizer {

    // 모델에 넘기는 영상 텍스트 최대 길이
    public static final int MAXIMUM_VIDEO_TEXT_LENGTH = 4000;
    private static final String VIDEO_TEXT_OPENING_TAG = "<video_text>";
    private static final String VIDEO_TEXT_CLOSING_TAG = "</video_text>";
    // 줄바꿈·탭을 뺀 제어문자
    private static final Pattern CONTROL_CHARACTER_PATTERN = Pattern.compile("[\\p{Cntrl}&&[^\\n\\t]]");
    // 텍스트 안에 섞인 구분 태그 (대소문자·공백 변형 포함)
    private static final Pattern DELIMITER_TAG_PATTERN =
            Pattern.compile("<\\s*/?\\s*video_text\\s*>", Pattern.CASE_INSENSITIVE);
    private static final Pattern EXCESSIVE_BLANK_LINE_PATTERN = Pattern.compile("\\n{3,}");

    /**
     * 원문 > 정리된 본문 (감싸기 전)
     */
    public String sanitize(String rawVideoText) {
        if (rawVideoText == null) {
            return "";
        }
        String withoutControlCharacters =
                CONTROL_CHARACTER_PATTERN.matcher(rawVideoText.replace("\r\n", "\n")).replaceAll("");
        String withoutDelimiterTags = DELIMITER_TAG_PATTERN.matcher(withoutControlCharacters).replaceAll("");
        String compactText = EXCESSIVE_BLANK_LINE_PATTERN.matcher(withoutDelimiterTags).replaceAll("\n\n").strip();
        return truncateByCodePoints(compactText);
    }

    /**
     * 원문 > 모델 입력 (<video_text> 안에 정리된 본문)
     */
    public String wrapAsVideoText(String rawVideoText) {
        return VIDEO_TEXT_OPENING_TAG + "\n" + sanitize(rawVideoText) + "\n" + VIDEO_TEXT_CLOSING_TAG;
    }

    // 이모지 등 2칸 문자가 중간에 잘리지 않게 코드포인트 기준으로 자름
    private String truncateByCodePoints(String text) {
        if (text.codePointCount(0, text.length()) <= MAXIMUM_VIDEO_TEXT_LENGTH) {
            return text;
        }
        return text.substring(0, text.offsetByCodePoints(0, MAXIMUM_VIDEO_TEXT_LENGTH));
    }
}
