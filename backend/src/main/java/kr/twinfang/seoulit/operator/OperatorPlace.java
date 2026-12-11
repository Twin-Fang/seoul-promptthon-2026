package kr.twinfang.seoulit.operator;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.Set;

/**
 * 최근 영상에 나온 장소 1곳 (영상은 한 번만 셈)
 * names: 데이터 서버에 같은 곳인지 물을 이름 (공식 제목 먼저)
 * officialContentId: 공식 장소와 연결 안 됐으면 null
 * evidence: 영상에서 뽑은 근거 구절
 */
public record OperatorPlace(
        String placeKey,
        String displayName,
        List<String> names,
        String category,
        String areaHint,
        String evidence,
        String officialContentId,
        long viewCount,
        int videoCount,
        Map<String, Integer> videoCountByLanguage,
        Set<Long> videoIds,
        List<OperatorVideo> videos) {

    /**
     * 장소가 나온 영상 1개 (조회수·언어를 모르면 null, publishedOn은 게시일이 없으면 분석일)
     */
    public record OperatorVideo(
            String title,
            String url,
            String channelTitle,
            Long viewCount,
            String language,
            LocalDate publishedOn,
            String evidence) {
    }
}
