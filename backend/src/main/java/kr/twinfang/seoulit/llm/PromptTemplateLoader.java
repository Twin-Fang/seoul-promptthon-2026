package kr.twinfang.seoulit.llm;

import java.io.IOException;
import java.io.UncheckedIOException;
import java.nio.charset.StandardCharsets;
import org.springframework.core.io.ClassPathResource;
import org.springframework.stereotype.Component;

/**
 * 프롬프트 원문 읽기: resources/prompts/{파일명}
 */
@Component
public class PromptTemplateLoader {

    private static final String PROMPT_DIRECTORY = "prompts/";

    public String loadPrompt(String promptFileName) {
        ClassPathResource promptResource = new ClassPathResource(PROMPT_DIRECTORY + promptFileName);
        try {
            return promptResource.getContentAsString(StandardCharsets.UTF_8).strip();
        } catch (IOException exception) {
            throw new UncheckedIOException("Prompt file is missing: " + promptFileName, exception);
        }
    }
}
