package kr.twinfang.seoulit.evaluation;

import java.util.List;

/**
 * 정답 라벨이 붙은 평가 캡션 1건 (팀이 직접 쓴 글, 실제 영상 아님). expectedPlaces가 비면 "장소 없음"이 정답
 */
public record LabelledVideoCase(String caseId, String language, String caption, List<ExpectedPlace> expectedPlaces) {

    public LabelledVideoCase {
        expectedPlaces = expectedPlaces == null ? List.of() : List.copyOf(expectedPlaces);
    }

    /**
     * 정답 장소 1곳
     * nameAliases: 같은 곳의 다른 표기(한국어·영어·원문), expectedOfficialTitleContains: 재단 공식 제목(사람이 읽는 라벨)
     * expectedOfficialBaseIds: 정답으로 인정하는 공식 콘텐츠 base_id (재단 MCP로 확인한 값, 언어판 공통)
     * isNotInOfficialData: 지어낸 곳이라 공식 데이터에 없어야 정답, isOptional: 뽑아도 안 뽑아도 채점에서 제외
     */
    public record ExpectedPlace(
            String name,
            List<String> nameAliases,
            String expectedOfficialTitleContains,
            List<String> expectedOfficialBaseIds,
            boolean isNotInOfficialData,
            boolean isOptional) {

        public ExpectedPlace {
            nameAliases = nameAliases == null ? List.of() : List.copyOf(nameAliases);
            expectedOfficialBaseIds = expectedOfficialBaseIds == null ? List.of() : List.copyOf(expectedOfficialBaseIds);
        }

        /**
         * 대조 결과 <-> 정답: base_id가 있으면 콘텐츠 ID 끝자리 비교, 없으면 제목 포함 비교
         */
        public boolean isExpectedOfficialEntry(String matchedContentId, String matchedTitle) {
            if (!expectedOfficialBaseIds.isEmpty()) {
                return matchedContentId != null && expectedOfficialBaseIds.stream().anyMatch(matchedContentId::endsWith);
            }
            return matchedTitle != null && expectedOfficialTitleContains != null
                    && matchedTitle.toLowerCase().contains(expectedOfficialTitleContains.toLowerCase());
        }
    }
}
