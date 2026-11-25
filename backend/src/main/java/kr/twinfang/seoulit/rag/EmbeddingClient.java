package kr.twinfang.seoulit.rag;

import com.fasterxml.jackson.databind.JsonNode;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import kr.twinfang.seoulit.config.RestClientFactory;
import kr.twinfang.seoulit.config.SeoulitExpansionProperties;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;

/**
 * 임베딩 서버 호출 (Ollama 호환): POST {base}/api/embed, 헤더 X-API-Key
 * 본문 {"model","input":[...]} > {"embeddings":[[768개 실수], ...]}
 */
@Component
public class EmbeddingClient {

    public static final int VECTOR_DIMENSIONS = 768;
    private static final String EMBED_PATH = "/api/embed";
    private static final String API_KEY_HEADER = "X-API-Key";
    // 기본 Java User-Agent는 서버 앞단에서 403으로 막힘
    private static final String USER_AGENT_HEADER_VALUE = "seoulit-backend";
    // 분석 중 질의 임베딩 타임아웃 (색인 묶음보다 짧게)
    private static final int QUERY_TIMEOUT_SECONDS = 8;
    // 임베딩 입력 1건 최대 길이 (모델 입력 한도 안쪽)
    private static final int MAXIMUM_INPUT_LENGTH = 1200;

    private final SeoulitExpansionProperties.Embedding embeddingProperties;
    private final RestClient documentRestClient;
    private final RestClient queryRestClient;

    public EmbeddingClient(SeoulitExpansionProperties expansionProperties) {
        this.embeddingProperties = expansionProperties.embedding();
        this.documentRestClient = RestClientFactory.createRestClient(embeddingProperties.timeoutSeconds());
        this.queryRestClient = RestClientFactory.createRestClient(QUERY_TIMEOUT_SECONDS);
    }

    public boolean isConfigured() {
        return embeddingProperties.isConfigured();
    }

    public String findModelName() {
        return embeddingProperties.model();
    }

    /**
     * 색인 문장 묶음 임베딩 (입력과 같은 순서)
     */
    public List<float[]> embedDocuments(List<String> documentTexts) {
        return embed(documentRestClient, documentTexts);
    }

    /**
     * 검색 질의 묶음 임베딩 (입력과 같은 순서, 짧은 타임아웃)
     */
    public List<float[]> embedQueries(List<String> queryTexts) {
        return embed(queryRestClient, queryTexts);
    }

    private List<float[]> embed(RestClient restClient, List<String> texts) {
        if (!isConfigured()) {
            throw new EmbeddingException("embedding server is not configured");
        }
        List<String> inputTexts = texts.stream().map(this::truncateInput).toList();
        JsonNode responseBody;
        try {
            responseBody = restClient.post()
                    .uri(embeddingProperties.baseUrl().strip().replaceAll("/+$", "") + EMBED_PATH)
                    .contentType(MediaType.APPLICATION_JSON)
                    .header(API_KEY_HEADER, embeddingProperties.apiKey() == null ? "" : embeddingProperties.apiKey())
                    .header("User-Agent", USER_AGENT_HEADER_VALUE)
                    .body(Map.of("model", embeddingProperties.model(), "input", inputTexts))
                    .retrieve()
                    .body(JsonNode.class);
        } catch (RestClientException | IllegalArgumentException exception) {
            // 주소·키가 섞일 수 있어 예외 종류만 남김
            throw new EmbeddingException("embedding request failed: " + exception.getClass().getSimpleName(), exception);
        }
        return readEmbeddings(responseBody, inputTexts.size());
    }

    // 응답 검증: 건수 일치, 차원 768
    private List<float[]> readEmbeddings(JsonNode responseBody, int expectedCount) {
        JsonNode embeddingNodes = responseBody == null ? null : responseBody.path("embeddings");
        if (embeddingNodes == null || !embeddingNodes.isArray() || embeddingNodes.size() != expectedCount) {
            throw new EmbeddingException("embedding response count mismatch");
        }
        List<float[]> embeddings = new ArrayList<>();
        for (JsonNode embeddingNode : embeddingNodes) {
            if (embeddingNode.size() != VECTOR_DIMENSIONS) {
                throw new EmbeddingException("embedding dimension mismatch: " + embeddingNode.size());
            }
            float[] embedding = new float[VECTOR_DIMENSIONS];
            for (int dimensionIndex = 0; dimensionIndex < VECTOR_DIMENSIONS; dimensionIndex++) {
                embedding[dimensionIndex] = (float) embeddingNode.get(dimensionIndex).asDouble();
            }
            embeddings.add(embedding);
        }
        return embeddings;
    }

    private String truncateInput(String text) {
        String safeText = text == null || text.isBlank() ? "-" : text;
        return safeText.length() <= MAXIMUM_INPUT_LENGTH ? safeText : safeText.substring(0, MAXIMUM_INPUT_LENGTH);
    }
}
