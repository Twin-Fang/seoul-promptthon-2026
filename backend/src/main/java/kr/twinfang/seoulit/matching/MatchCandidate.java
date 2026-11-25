package kr.twinfang.seoulit.matching;

import kr.twinfang.seoulit.visitseoul.OfficialCandidate;

/**
 * S4에 넘기는 후보 1건: 공식 콘텐츠, 찾은 경로, 벡터 유사도(0~1, 키워드만이면 null)
 */
public record MatchCandidate(OfficialCandidate candidate, CandidateSource source, Double similarity) {
}
