package kr.twinfang.seoulit.video;

/**
 * S1 수집 입력: 링크, 붙여 넣은 캡션
 */
public record VideoCollectRequest(String url, String captionText) {

    public static VideoCollectRequest createForSubmission(String url, String captionText) {
        return new VideoCollectRequest(url, captionText);
    }
}
