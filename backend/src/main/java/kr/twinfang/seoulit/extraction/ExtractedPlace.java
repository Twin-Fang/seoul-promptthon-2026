package kr.twinfang.seoulit.extraction;

import com.fasterxml.jackson.annotation.JsonPropertyDescription;

/**
 * S2가 뽑은 장소 1건 (Claude 구조화 출력 형태, 모르는 값은 빈 문자열)
 */
public record ExtractedPlace(
        @JsonPropertyDescription("Place name exactly as written in the video text") String nameOriginal,
        @JsonPropertyDescription("Official Korean name in Hangul, empty string if unknown") String nameKo,
        @JsonPropertyDescription("Common English (romanized) name, empty string if unknown") String nameEn,
        PlaceCategory category,
        @JsonPropertyDescription(
                        "Seoul neighborhood in romanized English without suffix, e.g. Ikseon, Seongsu, Myeongdong;"
                                + " empty string if unknown")
                String areaHint,
        @JsonPropertyDescription(
                        "Phrase copied verbatim from the video text or from text visible in the thumbnail image,"
                                + " 80 characters or fewer")
                String evidence,
        ExtractionConfidence confidence,
        @JsonPropertyDescription("TEXT if the evidence is in the video text, THUMBNAIL if it is only in the image")
                EvidenceSource evidenceSource,
        @JsonPropertyDescription("The same neighborhood in Hangul without suffix, e.g. 익선, 성수, 안국;"
                        + " empty string if unknown")
                String areaHintKo) {

    public ExtractedPlace(
            String nameOriginal, String nameKo, String nameEn, PlaceCategory category, String areaHint,
            String evidence, ExtractionConfidence confidence) {
        this(nameOriginal, nameKo, nameEn, category, areaHint, evidence, confidence, EvidenceSource.TEXT, "");
    }
}
