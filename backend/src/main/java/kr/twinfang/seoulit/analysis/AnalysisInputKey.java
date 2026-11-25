package kr.twinfang.seoulit.analysis;

/**
 * 저장 결과를 찾는 입력 키: {영상 ID 또는 캡션 해시 ID}:{화면 언어}
 * 캡션 원문은 키에 넣지 않음 (S1이 만든 caption-{SHA-256 앞 16자} 사용)
 */
public final class AnalysisInputKey {

    private static final String KEY_DELIMITER = ":";

    private AnalysisInputKey() {
    }

    public static String build(String externalVideoId, String uiLanguage) {
        return externalVideoId + KEY_DELIMITER + uiLanguage;
    }
}
