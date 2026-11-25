package kr.twinfang.seoulit.dashboard;

import kr.twinfang.seoulit.rag.PlaceIndexService;
import kr.twinfang.seoulit.rag.PlaceIndexStatus;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/**
 * RAG 색인 API (DEV-SPEC 11.2): 색인 만들기 시작, 상태 조회 (AdminAuthInterceptor가 X-Admin-Token 검증)
 */
@RestController
@RequestMapping("/api/dashboard/place-index")
@RequiredArgsConstructor
public class PlaceIndexController {

    private final PlaceIndexService placeIndexService;

    /**
     * 색인 만들기 시작(백그라운드). 기본은 이어 하기(색인된 ID 건너뜀), isFullRebuild=true면 비우고 다시
     * isStarted: RAG가 꺼졌거나 이미 도는 중이면 false
     */
    @PostMapping("/rebuild")
    public RebuildResponse rebuildPlaceIndex(@RequestParam(defaultValue = "false") boolean isFullRebuild) {
        return new RebuildResponse(placeIndexService.startRebuild(isFullRebuild));
    }

    @GetMapping("/status")
    public PlaceIndexStatus findPlaceIndexStatus() {
        return placeIndexService.findStatus();
    }

    public record RebuildResponse(boolean isStarted) {
    }
}
