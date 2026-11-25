package kr.twinfang.seoulit.video;

/**
 * S1 수집 입력: 링크, 붙여 넣은 캡션, 미리 준비된 영상(샘플 수집용, 없으면 null)
 */
public record VideoCollectRequest(String url, String captionText, CollectedVideo presetVideo) {

    public static VideoCollectRequest createForSubmission(String url, String captionText) {
        return new VideoCollectRequest(url, captionText, null);
    }

    public static VideoCollectRequest createForPreset(CollectedVideo presetVideo) {
        return new VideoCollectRequest(null, null, presetVideo);
    }
}
