package kr.twinfang.seoulit.timeline;

import java.util.List;
import kr.twinfang.seoulit.extraction.ExtractedPlace;

/**
 * 구간 읽기 결과를 합친 것: 구간 목록(장소 키 연결), 중복을 합친 장소 목록(등장 구간 포함)
 */
public record MergedTimeline(List<MergedSegment> segments, List<MergedPlace> places) {

    public record MergedSegment(
            double startSeconds, double endSeconds, String speechText, String seenSummary,
            List<String> visibleTexts, List<String> placeKeys, String imageBase64) {
    }

    public record MergedPlace(String placeKey, ExtractedPlace extractedPlace, List<TimeRange> appearances) {
    }
}
