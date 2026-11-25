package kr.twinfang.seoulit.config;

import com.anthropic.client.AnthropicClient;
import com.anthropic.client.okhttp.AnthropicOkHttpClient;
import java.time.Duration;
import org.springframework.boot.autoconfigure.condition.ConditionalOnExpression;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

/**
 * Claude 클라이언트 빈: 키 주입, 타임아웃 설정
 * LLM_API_KEY 없으면 빈 미생성 > ClaudeClient가 LLM_NOT_CONFIGURED 반환
 */
@Configuration
public class AnthropicClientConfig {

    // SDK 자체 재시도 끔 (재시도 1회는 ClaudeClient가 직접 수행)
    private static final int SDK_MAX_RETRY_COUNT = 0;

    @Bean
    @ConditionalOnExpression("!'${seoulit.llm.api-key:}'.isBlank()")
    public AnthropicClient anthropicClient(SeoulitProperties seoulitProperties) {
        return AnthropicOkHttpClient.builder()
                .apiKey(seoulitProperties.llm().apiKey())
                .timeout(Duration.ofSeconds(seoulitProperties.llm().timeoutSeconds()))
                .maxRetries(SDK_MAX_RETRY_COUNT)
                .build();
    }
}
