package kr.twinfang.seoulit.visitseoul;

import java.util.List;

/**
 * match_place 결과: 데이터 서버가 확정한 콘텐츠 ID(없으면 null), 후보 목록(서버 순서)
 */
public record PlaceMatchAnswer(String confirmedContentId, List<Hit> hits) {

    // isSemantic: 이름이 아니라 의미 유사도로 찾은 후보
    public record Hit(OfficialCandidate candidate, boolean isSemantic) {
    }

    public static PlaceMatchAnswer createEmpty() {
        return new PlaceMatchAnswer(null, List.of());
    }
}
