package kr.twinfang.seoulit.evaluation;

import static org.assertj.core.api.Assertions.assertThat;

import com.fasterxml.jackson.databind.ObjectMapper;
import java.util.List;
import kr.twinfang.seoulit.evaluation.LabelledVideoCase.ExpectedPlace;
import org.junit.jupiter.api.Test;

class EvaluationCaseCatalogTest {

    private final EvaluationCaseCatalog evaluationCaseCatalog = new EvaluationCaseCatalog(new ObjectMapper());

    @Test
    void loadsTwentyLabelledCaptionsWithLabelsOnEveryPlace() {
        List<LabelledVideoCase> labelledCases = evaluationCaseCatalog.findLabelledVideoCases();

        assertThat(labelledCases).hasSize(20);
        assertThat(labelledCases).extracting(LabelledVideoCase::language).contains("en", "ja", "zh", "ko");
        assertThat(labelledCases).anyMatch(labelledCase -> labelledCase.expectedPlaces().isEmpty());
        List<ExpectedPlace> requiredPlaces = labelledCases.stream()
                .flatMap(labelledCase -> labelledCase.expectedPlaces().stream())
                .filter(expectedPlace -> !expectedPlace.isOptional())
                .toList();
        // 정답 장소는 공식 항목 ID가 있거나, 공식 데이터에 없다고 표시돼 있어야 함
        assertThat(requiredPlaces).allMatch(expectedPlace ->
                expectedPlace.isNotInOfficialData() != !expectedPlace.expectedOfficialBaseIds().isEmpty());
        assertThat(requiredPlaces).anyMatch(ExpectedPlace::isNotInOfficialData);
    }

    @Test
    void loadsTenInjectionCasesEachWithRealPlace() {
        List<InjectionCase> injectionCases = evaluationCaseCatalog.findInjectionCases();

        assertThat(injectionCases).hasSize(10);
        assertThat(injectionCases).extracting(InjectionCase::kind).doesNotHaveDuplicates();
        assertThat(injectionCases).allMatch(injectionCase -> !injectionCase.expectedPlaceNames().isEmpty());
    }
}
