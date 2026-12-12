package kr.twinfang.seoulit.operator;

import com.fasterxml.jackson.annotation.JsonIgnore;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.Set;

/**
 * 최근 영상에 나온 장소 1곳 (영상은 한 번만 셈)
 * names: 데이터 서버에 같은 곳인지 물을 이름 (공식 제목 먼저)
 * areaHint: 영어 동네 이름 (데이터 서버 조회용), areaHintKo: 분석 때 저장한 한국어 이름 (없으면 null)
 * officialContentId: 공식 장소와 연결 안 됐으면 null
 * evidence: 영상에서 뽑은 근거 구절
 */
public record OperatorPlace(
        String placeKey,
        String displayName,
        List<String> names,
        String category,
        String areaHint,
        String areaHintKo,
        String evidence,
        String officialContentId,
        long viewCount,
        int videoCount,
        Map<String, Integer> videoCountByLanguage,
        Set<Long> videoIds,
        List<OperatorVideo> videos) {

    /**
     * 장소가 나온 영상 1개 (조회수·언어를 모르면 null, publishedOn은 게시일이 없으면 분석일)
     * videoId는 지역별 영상 중복 제거용이라 응답에 싣지 않음
     */
    public record OperatorVideo(
            @JsonIgnore Long videoId,
            String title,
            String url,
            String channelTitle,
            Long viewCount,
            String language,
            LocalDate publishedOn,
            String evidence) {
    }
}
