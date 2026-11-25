package kr.twinfang.seoulit.extraction;

/**
 * 추출 확신도: HIGH 이름이 그대로 나옴, MID 단서로 특정, LOW 모호함
 */
public enum ExtractionConfidence {
    HIGH,
    MID,
    LOW;

    public String toApiValue() {
        return name().toLowerCase();
    }
}
