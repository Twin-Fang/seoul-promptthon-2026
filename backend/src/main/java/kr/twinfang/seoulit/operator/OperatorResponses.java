package kr.twinfang.seoulit.operator;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import kr.twinfang.seoulit.operator.OperatorDataTypes.Festival;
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
     * 장소(같은 영상에만 나온 장소는 묶음)의 영상 조회수 (막대 1개)
     * viewShare: 나온 영상의 조회수 합 (조회수를 아는 영상만), 필드 이름은 DB 저장본(operator_snapshot)과 맞춤
     * languageCount: 영상 언어 수 (언어 미상 제외)
     */
    public record PlaceViewShare(
            String placeKey,
            String displayName,
            long viewShare,
            int videoCount,
            int languageCount,
            boolean isRegistered) {
    }

    /**
     * 원그래프 조각 1개. code: 언어 코드(en, ja, other 등) 또는 장소 상태(CONFIRMED, NEEDS_TRANSLATION,
     * NOT_REGISTERED, NEEDS_VERIFICATION), ratio: 전체 중 비율 (0~1)
     */
    public record RatioSlice(String code, int count, double ratio) {
    }

    /**
     * 콘텐츠 분석 그래프용 계산 결과 (최근 3개월)
     * topViewedPlaces: 영상 조회수 합이 큰 순, languageRatios: 영상 언어 비율, placeStatusRatios: 확인한 장소의 상태 비율
     */
    public record ContentInsights(
            List<PlaceViewShare> topViewedPlaces,
            List<RatioSlice> languageRatios,
            List<RatioSlice> placeStatusRatios) {

        public static ContentInsights empty() {
            return new ContentInsights(List.of(), List.of(), List.of());
        }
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
            List<TodoItem> outdated,
            ContentInsights contentInsights) {

        // 그래프 계산 없이 만드는 경우 (그래프 칸은 빈 값)
        public TodoResponse(
                LocalDate periodStart,
                LocalDate periodEnd,
                long totalVideoCount,
                boolean isVisitSeoulCheckAvailable,
                int uncheckedPlaceCount,
                List<TodoItem> newContent,
                List<TodoItem> verify,
                List<TodoItem> translate,
                List<TodoItem> outdated) {
            this(periodStart, periodEnd, totalVideoCount, isVisitSeoulCheckAvailable, uncheckedPlaceCount,
                    newContent, verify, translate, outdated, ContentInsights.empty());
        }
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

    /**
     * 지역에 나온 장소 1곳 (최근 8주 영상 기준, placeKey는 할 일 항목과 같은 값)
     * viewCount: 8주 안 영상의 조회수 합 (조회수를 모르는 영상은 0)
     */
    public record AreaPlace(
            String placeKey, String displayName, String category, int videoCount, long viewCount) {
    }

    /**
     * 지역 1곳의 최근 8주 쇼츠 현황. 지역 이름·좌표는 데이터 서버 값, 영상은 지역마다 중복 없이 셈
     * weeklyVideoCounts: 오래된 주부터 8개, recent = 마지막 4주, previous = 그 앞 4주
     * multiple = recent ÷ max(previous, 1) (소수 1자리), isRising = 급상승(이전 0인 새로 등장은 false), categoryVideoCounts: 분류 이름 > 영상 수 (분류 없음은 "기타")
     * placeKeys: 이 지역으로 판정된 장소, aiEstimatedPlaceCount: 그중 AI가 추정한 장소 수
     */
    public record TrendArea(
            String name,
            double latitude,
            double longitude,
            int videoCount,
            List<Integer> weeklyVideoCounts,
            int recentVideoCount,
            int previousVideoCount,
            double multiple,
            boolean isRising,
            Map<String, Integer> categoryVideoCounts,
            List<AreaPlace> places,
            int aiEstimatedPlaceCount,
            List<String> placeKeys) {
    }

    /**
     * 실태조사에 없는 지역(동 이름 등) 1곳
     */
    public record OutsideArea(String name, int videoCount, List<String> placeKeys) {
    }

    /**
     * 뜨는 지역 계산 결과. pendingPlaceCount는 지역 판정이 아직 안 된 장소 수,
     * aiEstimatedPlaceCount는 조사 지역에 센 장소 중 AI 추정 수
     */
    public record AreaTrend(
            List<TrendArea> areas,
            List<OutsideArea> outsideAreas,
            int pendingPlaceCount,
            int aiEstimatedPlaceCount) {
    }

    /**
     * 뜨는 지역 API 응답. isAvailable이 false면 지역 목록이나 지역 판정을 데이터 서버에서 받지 못한 것
     * (숫자는 0, 목록은 비어 있음). totalVideoCount는 최근 8주 안에 분석한 영상 수
     */
    public record AreaResponse(
            boolean isAvailable,
            long totalVideoCount,
            int minimumVideoCount,
            double risingMultiple,
            int pendingPlaceCount,
            int aiEstimatedPlaceCount,
            List<TrendArea> areas,
            List<OutsideArea> outsideAreas) {
    }

    /**
     * 축제·행사 API 응답. isAvailable이 false면 데이터 서버에서 받지 못한 것 (목록은 비어 있음)
     * requiresArea: 위치 없이 전체 조회가 안 되어 areaNames 중 하나를 골라야 함
     * totalCount는 데이터 서버가 주지 않으면 null
     */
    public record FestivalResponse(
            boolean isAvailable,
            boolean requiresArea,
            List<String> areaNames,
            int page,
            boolean hasNext,
            Integer totalCount,
            List<Festival> festivals) {
    }

    /**
     * 브리핑 소제목 1개. topic: POPULAR_PLACE, TRENDING_AREA, VIDEO_LANGUAGE, VISIT_SEOUL_GAP 중 하나
     */
    public record BriefingSection(String topic, List<String> sentences) {
    }

    /**
     * AI 브리핑 API 응답. isAvailable이 false면 만들지 못한 것 (summary는 빈 문자열, sections는 비어 있음)
     * generatedAt: 만든 시각(+09:00), 캐시된 응답은 처음 만든 시각
     */
    public record BriefingResponse(
            boolean isAvailable, String generatedAt, String summary, List<BriefingSection> sections) {
    }
}
