package kr.twinfang.seoulit.analysis;

import kr.twinfang.seoulit.video.VideoTextCollector;

/**
 * 저장 결과를 찾는 입력 키: {영상 ID 또는 캡션 해시 ID}:{화면 언어}[:{본문 해시 ID}]
 * 링크에 본문을 덧붙이면 별도 키 (본문이 섞인 결과가 링크만 넣은 사람에게 가지 않게)
 * 캡션 원문은 키에 넣지 않음 (caption-{SHA-256 앞 16자} 사용)
 */
public final class AnalysisInputKey {

    private static final String KEY_DELIMITER = ":";

    private AnalysisInputKey() {
    }

    public static String build(String externalVideoId, String uiLanguage) {
        return externalVideoId + KEY_DELIMITER + uiLanguage;
    }

    public static String build(String externalVideoId, String uiLanguage, String captionText) {
        String key = build(externalVideoId, uiLanguage);
        if (captionText == null || captionText.isBlank()) {
            return key;
        }
        String captionVideoId = VideoTextCollector.buildCaptionVideoId(captionText);
        // 캡션만 넣은 입력은 영상 ID가 이미 본문 해시
        return captionVideoId.equals(externalVideoId) ? key : key + KEY_DELIMITER + captionVideoId;
    }
}
