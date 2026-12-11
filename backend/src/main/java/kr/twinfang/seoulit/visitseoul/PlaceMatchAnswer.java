package kr.twinfang.seoulit.visitseoul;

import com.fasterxml.jackson.databind.JsonNode;
import java.util.List;

/**
 * match_place 결과: 확정한 콘텐츠 ID(없으면 null), 후보 목록(서버 순서), 관광 데이터 밖에서 확인한 가게(없으면 null),
 * 장소를 확인해 준 출처 (tourApi, visitSeoul, businessLicense, mapSearch), match_place 원본(화면 표시용)
 */
public record PlaceMatchAnswer(String confirmedContentId, List<Hit> hits, LocatedPlace locatedPlace,
        List<String> verifiedSources, JsonNode matchResult) {

    // isSemantic: 이름이 아니라 의미 유사도로 찾은 후보
    public record Hit(OfficialCandidate candidate, boolean isSemantic) {
    }

    public static PlaceMatchAnswer createEmpty() {
        return new PlaceMatchAnswer(null, List.of(), null, List.of(), null);
    }
}
