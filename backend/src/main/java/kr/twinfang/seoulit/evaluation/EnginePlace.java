package kr.twinfang.seoulit.evaluation;

/**
 * 엔진이 뽑은 장소 1곳의 평가용 요약 (대조되지 않았으면 matchedContentId·matchedTitle은 null)
 */
public record EnginePlace(
        String nameOriginal, String nameKo, String nameEn, String matchedContentId, String matchedTitle) {

    public boolean isMatched() {
        return matchedContentId != null;
    }
}
