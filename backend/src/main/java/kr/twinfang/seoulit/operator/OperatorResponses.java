package kr.twinfang.seoulit.operator;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import kr.twinfang.seoulit.operator.OperatorDataTypes.VisitSeoulUpdate;
import kr.twinfang.seoulit.operator.OperatorPlace.OperatorVideo;

/**
 * 운영자 API 응답 형식
 */
public final class OperatorResponses {

    private OperatorResponses() {
    }

    /**
     * 할 일 1건. why는 목록에 들어온 이유
     * missingLanguages, lastUpdatedOn, visitSeoulUrl은 비짓서울에서 찾은 곳만 값이 있음
     * isRegistered: 비짓서울 새 소식에 같은 이름이 올라왔는지
     */
    public record TodoItem(
            String placeKey,
            String displayName,
            List<String> names,
            String category,
            String areaHint,
            long viewCount,
            int videoCount,
            Map<String, Integer> videoCountByLanguage,
            String why,
            List<String> missingLanguages,
            String lastUpdatedOn,
            String visitSeoulUrl,
            boolean isRegistered,
            List<OperatorVideo> videos) {
    }

    /**
     * 할 일 4목록. uncheckedPlaceCount는 조회하지 못해 어느 목록에도 넣지 않은 장소 수
     */
    public record TodoLists(
            List<TodoItem> newContent,
            List<TodoItem> verify,
            List<TodoItem> translate,
            List<TodoItem> outdated,
            int uncheckedPlaceCount) {
    }

    /**
     * totalVideoCount는 기간 안에 분석한 영상 수 (장소가 없는 영상 포함)
     */
    public record TodoResponse(
            LocalDate periodStart,
            LocalDate periodEnd,
            long totalVideoCount,
            boolean isVisitSeoulCheckAvailable,
            int uncheckedPlaceCount,
            List<TodoItem> newContent,
            List<TodoItem> verify,
            List<TodoItem> translate,
            List<TodoItem> outdated) {
    }

    /**
     * 비짓서울 새 소식 한 쪽. isAvailable이 false면 데이터 서버에서 받지 못한 것 (목록은 비어 있음)
     */
    public record UpdateResponse(
            boolean isAvailable,
            int page,
            int pageSize,
            boolean hasNext,
            int totalCount,
            List<VisitSeoulUpdate> updates) {
    }
}
