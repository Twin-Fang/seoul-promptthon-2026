package kr.twinfang.seoulit.dashboard;

import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.TreeMap;
import java.util.stream.Collectors;
import kr.twinfang.seoulit.analysis.AnalysisResponse;
import kr.twinfang.seoulit.analysis.AnalysisResponse.PlaceCard;
import kr.twinfang.seoulit.analysis.MatchStatus;
import kr.twinfang.seoulit.analysis.PlaceKeyBuilder;
import kr.twinfang.seoulit.dashboard.CollectionFunnelCalculator.FunnelMention;
import kr.twinfang.seoulit.dashboard.WeeklyReportResponse.CollectionFunnel;

/**
 * 수집 1회 요약: 이번에 새로 분석한 영상들의 깔때기(측정값), 언어별 영상 수
 */
public final class CollectionRunSummarizer {

    private CollectionRunSummarizer() {
    }

    public static CollectionFunnel calculateFunnel(List<AnalysisResponse> analysisResponses) {
        Set<String> videoKeys = analysisResponses.stream()
                .map(analysisResponse -> analysisResponse.video().externalVideoId())
                .collect(Collectors.toSet());
        List<FunnelMention> funnelMentions = analysisResponses.stream()
                .flatMap(analysisResponse -> analysisResponse.places().stream()
                        .map(placeCard -> new FunnelMention(
                                analysisResponse.video().externalVideoId(),
                                buildPlaceKey(placeCard),
                                placeCard.matchStatus() == MatchStatus.MATCHED)))
                .toList();
        return CollectionFunnelCalculator.calculate(videoKeys, funnelMentions);
    }

    /**
     * S2가 판별한 영상 언어별 수 (en, ja, zh, ko, other / 판별값이 없으면 unknown)
     */
    public static Map<String, Integer> countVideosByLanguage(List<AnalysisResponse> analysisResponses) {
        Map<String, Integer> videoCountByLanguage = new TreeMap<>();
        analysisResponses.forEach(analysisResponse -> videoCountByLanguage.merge(
                WeeklyPlaceAggregator.toLanguageKey(readContentLanguage(analysisResponse)), 1, Integer::sum));
        return videoCountByLanguage;
    }

    // 주간 집계와 같은 키: 대조된 곳은 공식 ID, 아니면 이름
    private static String buildPlaceKey(PlaceCard placeCard) {
        return placeCard.official() != null && placeCard.official().baseId() != null
                ? PlaceKeyBuilder.buildOfficialKey(placeCard.official().baseId())
                : PlaceKeyBuilder.buildNameKey(placeCard.displayName(), null, placeCard.nameOriginal());
    }

    private static String readContentLanguage(AnalysisResponse analysisResponse) {
        if (analysisResponse.rawModelOutputs() == null || analysisResponse.rawModelOutputs().extraction() == null) {
            return null;
        }
        String contentLanguage = analysisResponse.rawModelOutputs().extraction().path("contentLanguage").asText("");
        return contentLanguage.isBlank() ? null : contentLanguage;
    }
}
