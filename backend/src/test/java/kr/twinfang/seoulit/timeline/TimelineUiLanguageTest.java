package kr.twinfang.seoulit.timeline;

import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.mock;

import kr.twinfang.seoulit.analysis.AnalysisResultStore;
import kr.twinfang.seoulit.analysis.PlaceMatchingPipeline;
import kr.twinfang.seoulit.common.SeoulitException;
import kr.twinfang.seoulit.config.ExpansionPropertiesFixture;
import kr.twinfang.seoulit.video.VideoUrlParser;
import org.junit.jupiter.api.Test;

class TimelineUiLanguageTest {

    private final TimelineService timelineService = new TimelineService(
            mock(VideoUrlParser.class), mock(TimelineAnalyzerClient.class), mock(TimelineSegmentReader.class),
            mock(TimelineAssembler.class), mock(TimelineResponseBuilder.class), mock(PlaceMatchingPipeline.class),
            mock(AnalysisResultStore.class), ExpansionPropertiesFixture.create());

    @Test
    void acceptsLanguageWithSpacesAndLowerCase() {
        // 언어 검사를 통과하면 다음 단계인 링크 검사에서 멈춤 (파서가 링크를 읽지 못하게 둠)
        assertThatThrownBy(() -> timelineService.analyze(new TimelineRequest("not-a-link", " zh-tw ")))
                .isInstanceOf(SeoulitException.class)
                .hasMessageContaining("YouTube");
    }

    @Test
    void rejectsUnsupportedLanguage() {
        assertThatThrownBy(() -> timelineService.analyze(new TimelineRequest("not-a-link", "xx")))
                .isInstanceOf(SeoulitException.class)
                .hasMessageContaining("uiLanguage must be one of");
    }
}
