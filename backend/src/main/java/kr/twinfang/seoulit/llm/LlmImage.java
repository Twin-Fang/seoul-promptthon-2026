package kr.twinfang.seoulit.llm;

/**
 * 모델에 함께 보내는 이미지 1장: URL 또는 base64 중 하나 (base64면 mediaType 필수: image/jpeg 등)
 */
public record LlmImage(String url, String base64Data, String mediaType) {

    public static LlmImage createFromUrl(String url) {
        return new LlmImage(url, null, null);
    }

    public static LlmImage createFromBase64(String base64Data, String mediaType) {
        return new LlmImage(null, base64Data, mediaType);
    }

    public boolean isUrlSource() {
        return url != null;
    }
}
