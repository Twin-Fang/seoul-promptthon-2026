package kr.twinfang.seoulit.rag;

import kr.twinfang.seoulit.visitseoul.OfficialCandidate;

/**
 * 벡터 검색 결과 1건: 색인된 공식 콘텐츠와 코사인 유사도(0~1)
 */
public record VectorSearchHit(OfficialCandidate candidate, double similarity) {
}
