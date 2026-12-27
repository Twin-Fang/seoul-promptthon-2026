package kr.twinfang.seoulit.admin;

import kr.twinfang.seoulit.admin.PromptSettingResponses.PromptSetting;
import kr.twinfang.seoulit.admin.PromptSettingResponses.PromptSettingHistory;
import kr.twinfang.seoulit.admin.PromptSettingResponses.PromptSettingList;
import kr.twinfang.seoulit.admin.PromptSettingResponses.PromptSettingUpdateRequest;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/**
 * AI 판정 프롬프트 API: 목록, 수정(비우면 기본값 복귀), 변경 이력
 * 관리자 인증 필요 (AdminWebConfig)
 */
@RestController
@RequestMapping("/api/admin/prompts")
@RequiredArgsConstructor
public class PromptSettingController {

    private final PromptSettingService promptSettingService;

    @GetMapping
    public PromptSettingList listPrompts() {
        return promptSettingService.listSettings();
    }

    @PutMapping("/{key}")
    public PromptSetting updatePrompt(
            @PathVariable String key, @RequestBody(required = false) PromptSettingUpdateRequest updateRequest) {
        return promptSettingService.updateSetting(key, updateRequest);
    }

    @GetMapping("/{key}/history")
    public PromptSettingHistory findPromptHistory(
            @PathVariable String key, @RequestParam(required = false) Integer limit) {
        return promptSettingService.findHistory(key, limit);
    }
}
