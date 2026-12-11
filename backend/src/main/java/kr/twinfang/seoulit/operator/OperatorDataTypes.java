package kr.twinfang.seoulit.operator;

import java.util.List;

/**
 * 운영자 화면이 데이터 서버에 묻고 받는 값 (저장하지 않음)
 */
public final class OperatorDataTypes {

    private OperatorDataTypes() {
    }

    /** 데이터 서버에 묻는 장소 1곳. key는 응답에서 장소를 가리키는 값, placeId는 공식 장소에 연결된 곳만 */
    public record PlaceQuery(
            String key, List<String> names, String category, String areaHint, String evidence, String placeId) {}

    /** 비짓서울에 콘텐츠가 있는지 (없으면 isFound 외의 값은 비어 있음) */
    public record VisitSeoulCheck(
            boolean isFound, String url, List<String> missingLanguages, String lastUpdatedOn, boolean isOutdated) {}

    /** 장소가 실제로 있는지: 확인됨, 확인 못 함, 지금 조회할 수 없음 */
    public enum Existence { CONFIRMED, UNCONFIRMED, UNAVAILABLE }

    /** AI가 같거나 관련 있다고 판정한 비짓서울 콘텐츠 1건 */
    public record RelatedItem(String id, String title, String relation, String reason, String url) {}

    /** status: ok, notFound, pending, unavailable */
    public record RelatedContent(String status, List<RelatedItem> items) {}

    /** 실태조사의 방문 장소 1곳. visitRate는 % */
    public record SurveyArea(String name, double visitRate, double latitude, double longitude) {}

    public record VisitRates(String source, String sourceUrl, int sampleSize, List<SurveyArea> places) {}

    /** status: ok, outside, undetermined, pending, unavailable */
    public record PlaceArea(String status, String areaName, String basis, String outsideName) {}

    /** type: PUBLISH, UPDATE, UNPUBLISH */
    public record VisitSeoulUpdate(String cid, String type, String occurredAt, String title, String url) {}

    public record UpdatePage(int page, int pageSize, boolean hasNext, int totalCount, List<VisitSeoulUpdate> updates) {}

    /** distanceMeters는 위치 없이 조회하면 null */
    public record Festival(
            String source, String id, String title, String startsOn, String endsOn, Integer distanceMeters,
            String url, String imageUrl) {}

    /** status: ok, notFound, unavailable. totalCount는 데이터 서버가 주지 않으면 null */
    public record FestivalPage(
            String status, int page, int pageSize, boolean hasNext, Integer totalCount, List<Festival> festivals) {}
}
