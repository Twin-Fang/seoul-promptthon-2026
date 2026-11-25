package kr.twinfang.seoulit.rag;

/**
 * 임베딩 서버 호출 실패 (연결 실패, 응답 형식·차원 불일치)
 */
public class EmbeddingException extends RuntimeException {

    public EmbeddingException(String message) {
        super(message);
    }

    public EmbeddingException(String message, Throwable cause) {
        super(message, cause);
    }
}
