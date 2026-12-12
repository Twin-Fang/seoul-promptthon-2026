package kr.twinfang.seoulit.officialinfo;

import com.fasterxml.jackson.databind.JsonNode;
import java.util.List;

/**
 * 서울관광재단 공식 정보 (status가 ok가 아니면 info는 null)
 */
public record OfficialInfoResponse(String status, Info info) {

    // 재단 원문 그대로, 없는 값은 null (images는 빈 목록)
    public record Info(
            String language,
            String title,
            String summary,
            String hours,
            String closedDays,
            String usageFee,
            String address,
            String phone,
            String homepage,
            // 비짓서울 공식 페이지
            String officialPageUrl,
            String subwayInfo,
            List<String> images,
            String description,
            // 예: "쇼핑 > 시장"
            String categoryPath,
            String businessDays,
            List<String> tags,
            // AI 번역한 값이 하나라도 있는지 (화면의 "AI 번역" 표시)
            boolean isTranslated,
            // 데이터 서버 응답 원본
            JsonNode raw) {
    }
}
