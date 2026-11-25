package kr.twinfang.seoulit.rag;

/**
 * S3 검색 방식: HYBRID 벡터+키워드, KEYWORD_ONLY 키워드만(색인 없음·임베딩 실패)
 */
public enum RetrievalMode {
    HYBRID,
    KEYWORD_ONLY
}
