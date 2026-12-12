package kr.twinfang.seoulit.placelanguage;

import com.fasterxml.jackson.annotation.JsonPropertyDescription;
import java.util.List;

/**
 * 번역 출력 전체 (Claude 구조화 출력 형태): 칸 이름 + 번역문 목록
 */
public record TranslatedTextList(
        @JsonPropertyDescription("One entry per input field, same field names as the input") List<Entry> entries) {

    public record Entry(
            @JsonPropertyDescription("Field name copied exactly from the input") String field,
            @JsonPropertyDescription("The translation of that field only") String text) {
    }
}
