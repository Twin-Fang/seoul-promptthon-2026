package kr.twinfang.seoulit.common;

import java.util.Set;

/**
 * 영상 언어 코드 정리: 언어가 아닌 ISO 특수 코드 판별, 집계용 코드 변환
 * 특수 코드 5개: zxx(언어 내용 없음), und(판별 불가), mis(미분류), mul(여러 언어), zx(zxx 를 2자로 자른 값)
 */
public final class ContentLanguageCodes {

    public static final String OTHER_LANGUAGE_CODE = "other";

    private static final Set<String> NON_LANGUAGE_CODES = Set.of("zxx", "und", "mis", "mul", "zx");

    private ContentLanguageCodes() {
    }

    /**
     * 언어를 알 수 없는 특수 코드인지 (대소문자 무시)
     */
    public static boolean isNonLanguageCode(String languageCode) {
        return languageCode != null && NON_LANGUAGE_CODES.contains(languageCode.strip().toLowerCase());
    }

    /**
     * 집계용 코드: 특수 코드(zx, zxx, und 등)는 other 로 모으고 나머지는 그대로
     */
    public static String toGroupingCode(String languageCode) {
        return isNonLanguageCode(languageCode) ? OTHER_LANGUAGE_CODE : languageCode;
    }
}
