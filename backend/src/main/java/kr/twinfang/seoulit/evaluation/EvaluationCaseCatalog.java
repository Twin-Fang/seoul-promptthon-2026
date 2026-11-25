package kr.twinfang.seoulit.evaluation;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.io.IOException;
import java.io.InputStream;
import java.io.UncheckedIOException;
import java.util.List;
import org.springframework.core.io.ClassPathResource;
import org.springframework.stereotype.Component;

/**
 * 평가 입력 읽기: eval/labelled-videos.json(정답 라벨 20건), eval/injection-cases.json(인젝션 10건)
 */
@Component
public class EvaluationCaseCatalog {

    private static final String LABELLED_VIDEOS_RESOURCE_PATH = "eval/labelled-videos.json";
    private static final String INJECTION_CASES_RESOURCE_PATH = "eval/injection-cases.json";

    private final List<LabelledVideoCase> labelledVideoCases;
    private final List<InjectionCase> injectionCases;

    public EvaluationCaseCatalog(ObjectMapper objectMapper) {
        this.labelledVideoCases = readResource(
                objectMapper, LABELLED_VIDEOS_RESOURCE_PATH, new TypeReference<List<LabelledVideoCase>>() {});
        this.injectionCases =
                readResource(objectMapper, INJECTION_CASES_RESOURCE_PATH, new TypeReference<List<InjectionCase>>() {});
    }

    public List<LabelledVideoCase> findLabelledVideoCases() {
        return labelledVideoCases;
    }

    public List<InjectionCase> findInjectionCases() {
        return injectionCases;
    }

    private static <T> List<T> readResource(
            ObjectMapper objectMapper, String resourcePath, TypeReference<List<T>> listType) {
        try (InputStream inputStream = new ClassPathResource(resourcePath).getInputStream()) {
            return List.copyOf(objectMapper.readValue(inputStream, listType));
        } catch (IOException exception) {
            throw new UncheckedIOException("Failed to read " + resourcePath, exception);
        }
    }
}
