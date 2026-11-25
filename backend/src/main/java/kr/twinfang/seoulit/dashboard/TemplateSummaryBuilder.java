package kr.twinfang.seoulit.dashboard;

import java.util.ArrayList;
import java.util.List;
import java.util.stream.Collectors;
import kr.twinfang.seoulit.common.KoreanCodeLabels;
import kr.twinfang.seoulit.dashboard.WeeklyReportResponse.LanguageGap;
import kr.twinfang.seoulit.dashboard.WeeklyReportResponse.TopPlace;
import org.springframework.stereotype.Component;

/**
 * 주간 요약 대체 문장 (S7 Claude 실패 시): 집계 숫자와 장소명만으로 만드는 한국어 고정 문형 2~4줄
 */
@Component
public class TemplateSummaryBuilder {

    private static final int MAXIMUM_TOP_PLACE_NAME_COUNT = 3;

    public List<String> buildSummaryLines(WeeklyReportResponse weeklyReport) {
        List<String> summaryLines = new ArrayList<>();
        WeeklyReportResponse.VideoCounts videoCounts = weeklyReport.videoCounts();
        String languageBreakdown = videoCounts.byLanguage().entrySet().stream()
                .map(entry -> KoreanCodeLabels.toLanguageName(entry.getKey()) + " " + entry.getValue() + "개")
                .collect(Collectors.joining(", "));
        summaryLines.add("이번 주에 영상 " + videoCounts.total() + "개를 분석했습니다"
                + (languageBreakdown.isEmpty() ? "." : "(" + languageBreakdown + ")."));
        if (!weeklyReport.topPlaces().isEmpty()) {
            TopPlace firstPlace = weeklyReport.topPlaces().get(0);
            String topPlaceNames = weeklyReport.topPlaces().stream()
                    .limit(MAXIMUM_TOP_PLACE_NAME_COUNT)
                    .map(TopPlace::displayName)
                    .collect(Collectors.joining(", "));
            summaryLines.add("관심점수 상위 장소는 " + topPlaceNames + " 순이며, 1위 관심점수는 "
                    + firstPlace.interestScore() + "입니다.");
        }
        if (!weeklyReport.missingFromVisitSeoul().isEmpty()) {
            summaryLines.add("자동 대조에서 찾지 못한 곳은 " + weeklyReport.missingFromVisitSeoul().size()
                    + "곳입니다(예: " + weeklyReport.missingFromVisitSeoul().get(0).displayName() + ").");
        }
        if (!weeklyReport.languageGaps().isEmpty()) {
            LanguageGap firstGap = weeklyReport.languageGaps().get(0);
            String missingLanguageNames = firstGap.missingLanguages().stream()
                    .map(KoreanCodeLabels::toLanguageName)
                    .collect(Collectors.joining(", "));
            summaryLines.add("관심이 높은데 언어판이 빈 곳은 " + weeklyReport.languageGaps().size()
                    + "곳입니다(예: " + firstGap.displayName() + " - " + missingLanguageNames + ").");
        }
        return summaryLines;
    }
}
