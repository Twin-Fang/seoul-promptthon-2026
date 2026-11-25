package kr.twinfang.seoulit.dashboard;

import java.util.HashSet;
import java.util.List;
import java.util.Set;
import kr.twinfang.seoulit.dashboard.WeeklyReportResponse.CollectionFunnel;

/**
 * 수집 영상 깔때기(측정값): 수집 영상 수 > 장소가 1곳 이상 나온 영상 수 > 서로 다른 추출 장소 수 > 공식 데이터와 대조된 장소 수
 * 장소는 집계 키(placeKey) 기준으로 1번만 셈. 같은 영상을 여러 번 분석해도 영상은 1개
 */
public final class CollectionFunnelCalculator {

    private CollectionFunnelCalculator() {
    }

    /**
     * collectedVideoKeys: 그 주에 분석이 끝난 수집 영상, collectedMentions: 그 영상들의 장소 언급
     */
    public static CollectionFunnel calculate(Set<String> collectedVideoKeys, List<FunnelMention> collectedMentions) {
        Set<String> videoKeysWithPlace = new HashSet<>();
        Set<String> extractedPlaceKeys = new HashSet<>();
        Set<String> matchedPlaceKeys = new HashSet<>();
        collectedMentions.stream()
                .filter(mention -> collectedVideoKeys.contains(mention.videoKey()))
                .forEach(mention -> {
                    videoKeysWithPlace.add(mention.videoKey());
                    extractedPlaceKeys.add(mention.placeKey());
                    if (mention.isMatched()) {
                        matchedPlaceKeys.add(mention.placeKey());
                    }
                });
        return new CollectionFunnel(
                collectedVideoKeys.size(), videoKeysWithPlace.size(), extractedPlaceKeys.size(),
                matchedPlaceKeys.size());
    }

    /**
     * 장소 언급 1건의 깔때기 입력 (videoKey: 외부 영상 ID)
     */
    public record FunnelMention(String videoKey, String placeKey, boolean isMatched) {
    }
}
