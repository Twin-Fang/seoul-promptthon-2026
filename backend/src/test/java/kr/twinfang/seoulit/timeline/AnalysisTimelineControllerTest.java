package kr.twinfang.seoulit.timeline;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.lang.reflect.Field;
import java.time.Clock;
import java.util.Arrays;
import kr.twinfang.seoulit.analysis.AnalysisResponse;
import kr.twinfang.seoulit.analysis.RealtimeRefresher;
import kr.twinfang.seoulit.common.AnalysisCostLimiter;
import kr.twinfang.seoulit.common.RequestRateLimiter;
import org.junit.jupiter.api.Test;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

/**
 * 타임라인 요청 API: 클라이언트별 분석 상한을 소모하지 않고 분당 제한만 거침 (#422)
 */
class AnalysisTimelineControllerTest {

    private static final String TIMELINE_PATH = "/api/analyses/shared/share-1/timeline";

    @Test
    void timelineRequestsDoNotConsumeClientAnalysisLimit() throws Exception {
        // 클라이언트 상한 1건: 새 분석이 이미 1건을 쓴 상태
        AnalysisCostLimiter analysisCostLimiter = new AnalysisCostLimiter(Clock.systemUTC(), 1, 100);
        analysisCostLimiter.acquire("client-1");
        AnalysisTimelineService analysisTimelineService = mock(AnalysisTimelineService.class);
        RealtimeRefresher realtimeRefresher = mock(RealtimeRefresher.class);
        AnalysisResponse response = mock(AnalysisResponse.class);
        when(analysisTimelineService.addTimeline("share-1")).thenReturn(response);
        when(realtimeRefresher.refresh(response)).thenReturn(response);
        MockMvc mockMvc = MockMvcBuilders.standaloneSetup(new AnalysisTimelineController(
                analysisTimelineService, new RequestRateLimiter(60), realtimeRefresher)).build();

        // 상한이 찬 클라이언트의 타임라인 요청도 매번 통과
        for (int attempt = 0; attempt < 3; attempt++) {
            mockMvc.perform(post(TIMELINE_PATH)).andExpect(status().isOk());
        }

        verify(analysisTimelineService, times(3)).addTimeline("share-1");
        // 새 분석 상한은 그대로 가득 참 (타임라인 요청이 더 쓰지도, 비우지도 않음)
        org.assertj.core.api.Assertions.assertThatThrownBy(() -> analysisCostLimiter.acquire("client-1"))
                .isInstanceOf(kr.twinfang.seoulit.common.SeoulitException.class);
    }

    @Test
    void controllerHasNoAnalysisCostLimiterDependency() {
        boolean hasLimiterField = Arrays.stream(AnalysisTimelineController.class.getDeclaredFields())
                .map(Field::getType)
                .anyMatch(AnalysisCostLimiter.class::equals);
        assertThat(hasLimiterField).isFalse();
    }
}
