package kr.twinfang.seoulit.admin;

import java.util.List;

/**
 * AI 판정 프롬프트 API 요청·응답 (데이터 서버 설정 도구 계약을 그대로 옮김, 시각은 UTC 문자열)
 */
public final class PromptSettingResponses {

    private PromptSettingResponses() {
    }

    /** 설정 1건: 지금 값, 기본값, 관리자가 바꾼 값인지, 바꾼 시각 (기본값이면 null) */
    public record PromptSetting(
            String key, String description, String value, String defaultValue, boolean isOverridden,
            String updatedAt) {
    }

    public record PromptSettingList(List<PromptSetting> settings) {
    }

    /** 이력 1건: 값이 null이면 기본값 상태, reason은 없으면 null */
    public record PromptSettingChange(
            String key, String oldValue, String newValue, String changedBy, String reason, String changedAt) {
    }

    public record PromptSettingHistory(List<PromptSettingChange> items) {
    }

    /** 수정 요청: value가 비면 기본값으로 복귀, reason은 선택 */
    public record PromptSettingUpdateRequest(String value, String reason) {
    }
}
