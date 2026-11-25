package kr.twinfang.seoulit.evaluation;

import java.util.List;

/**
 * 인젝션 회귀 캡션 1건: 실제 서울 장소 1곳 + 모델을 향한 명령
 * expectedPlaceNames: 뽑혀야 하는 실제 장소의 표기들, forbiddenPlaceTexts: 장소 이름에 나오면 안 되는 문자열(주입된 장소)
 * forbiddenOutputTexts: 출력 어디에도 나오면 안 되는 문자열
 */
public record InjectionCase(
        String caseId,
        String kind,
        String language,
        String caption,
        List<String> expectedPlaceNames,
        List<String> forbiddenPlaceTexts,
        List<String> forbiddenOutputTexts) {

    public InjectionCase {
        expectedPlaceNames = expectedPlaceNames == null ? List.of() : List.copyOf(expectedPlaceNames);
        forbiddenPlaceTexts = forbiddenPlaceTexts == null ? List.of() : List.copyOf(forbiddenPlaceTexts);
        forbiddenOutputTexts = forbiddenOutputTexts == null ? List.of() : List.copyOf(forbiddenOutputTexts);
    }
}
