package kr.twinfang.seoulit.operator;

import kr.twinfang.seoulit.common.ErrorCode;
import kr.twinfang.seoulit.common.SeoulitException;
import kr.twinfang.seoulit.operator.OperatorDataTypes.RelatedContent;
import kr.twinfang.seoulit.operator.OperatorResponses.AreaResponse;
import kr.twinfang.seoulit.operator.OperatorResponses.BriefingResponse;
import kr.twinfang.seoulit.operator.OperatorResponses.FestivalResponse;
import kr.twinfang.seoulit.operator.OperatorResponses.TodoResponse;
import kr.twinfang.seoulit.operator.OperatorResponses.UpdateResponse;
import kr.twinfang.seoulit.operator.TodoResolutionResponses.ResolutionEntry;
import kr.twinfang.seoulit.operator.TodoResolutionResponses.ResolutionHistoryResponse;
import kr.twinfang.seoulit.operator.TodoResolutionResponses.ResolveRequest;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/**
 * 재단 운영자 화면 API (관리자 로그인 필요): 할 일 목록, 할 일 처리·내역, 관련 비짓서울 콘텐츠, 비짓서울 새 소식, 뜨는 지역, 축제·행사, AI 브리핑
 */
@RestController
@RequestMapping("/api/admin/operator")
@RequiredArgsConstructor
public class OperatorController {

    private static final int MAXIMUM_NAME_LENGTH = 100;

    private final OperatorTodoService operatorTodoService;
    private final OperatorUpdateService operatorUpdateService;
    private final OperatorAreaService operatorAreaService;
    private final OperatorFestivalService operatorFestivalService;
    private final OperatorBriefingService operatorBriefingService;
    private final OperatorDataClient operatorDataClient;
    private final OperatorTodoResolutionService operatorTodoResolutionService;

    @GetMapping("/todos")
    public TodoResponse findTodos() {
        return operatorTodoService.findTodos();
    }

    @PostMapping("/todos/resolutions")
    public ResolutionEntry resolveTodo(@RequestBody ResolveRequest request) {
        return operatorTodoResolutionService.resolve(request);
    }

    @GetMapping("/todos/resolutions")
    public ResolutionHistoryResponse findTodoResolutions() {
        return operatorTodoResolutionService.findHistory();
    }

    @DeleteMapping("/todos/resolutions/{resolutionId}")
    public ResolutionEntry revertTodoResolution(@PathVariable long resolutionId) {
        return operatorTodoResolutionService.revert(resolutionId);
    }

    @GetMapping("/related")
    public RelatedContent findRelatedContent(@RequestParam String name) {
        if (name.isBlank() || name.length() > MAXIMUM_NAME_LENGTH) {
            throw new SeoulitException(ErrorCode.INVALID_INPUT, "name must be 1 to 100 characters.");
        }
        return operatorDataClient.findRelatedContent(name);
    }

    @GetMapping("/updates")
    public UpdateResponse findUpdates(@RequestParam(defaultValue = "1") int page) {
        if (page < 1) {
            throw new SeoulitException(ErrorCode.INVALID_INPUT, "page must be 1 or more.");
        }
        return operatorUpdateService.findUpdates(page);
    }

    @GetMapping("/areas")
    public AreaResponse findAreas() {
        return operatorAreaService.findAreas();
    }

    @GetMapping("/briefing")
    public BriefingResponse findBriefing() {
        return operatorBriefingService.findBriefing();
    }

    @GetMapping("/festivals")
    public FestivalResponse findFestivals(
            @RequestParam(required = false) String areaName,
            @RequestParam(required = false) String source,
            @RequestParam(defaultValue = "1") int page) {
        return operatorFestivalService.findFestivals(areaName, source, page);
    }
}
