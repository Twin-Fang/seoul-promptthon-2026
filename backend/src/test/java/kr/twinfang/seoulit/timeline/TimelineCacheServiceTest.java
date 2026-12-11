package kr.twinfang.seoulit.timeline;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.fasterxml.jackson.databind.ObjectMapper;
import java.time.Clock;
import java.util.List;
import java.util.Optional;
import kr.twinfang.seoulit.analysis.MatchStatus;
import kr.twinfang.seoulit.common.AnalysisCostLimiter;
import kr.twinfang.seoulit.config.ExpansionPropertiesFixture;
import kr.twinfang.seoulit.video.VideoUrlParser;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;

class TimelineCacheServiceTest {

    private final TimelineService timelineService = mock(TimelineService.class);
    private final TimelineCacheRepository repository = mock(TimelineCacheRepository.class);
    private final TimelineCacheService timelineCacheService = new TimelineCacheService(
            timelineService, repository, new AnalysisCostLimiter(Clock.systemUTC(), 10, 10), new VideoUrlParser(),
            new ObjectMapper(), ExpansionPropertiesFixture.create());

    @Test
    void savedResultIsReturnedWithoutCallingTheAnalyzerAgain() {
        TimelineRequest request = new TimelineRequest("https://www.youtube.com/shorts/abcdefghijk", "en");
        when(timelineService.analyze(any())).thenReturn(new TimelineResponse(
                new TimelineResponse.Video("abcdefghijk", "url", "title", 10), List.of(),
                List.of(new TimelineResponse.Place("key", "name", "name", "CAFE", "", "HIGH", MatchStatus.MATCHED,
                        null, List.of(), null)),
                5));
        timelineCacheService.analyze(request, "client");
        ArgumentCaptor<TimelineCacheEntry> savedEntry = ArgumentCaptor.forClass(TimelineCacheEntry.class);
        verify(repository).save(savedEntry.capture());
        when(repository.findById("abcdefghijk:en")).thenReturn(Optional.of(savedEntry.getValue()));

        timelineCacheService.analyze(request, "client");

        verify(timelineService, times(1)).analyze(any());
    }
}
