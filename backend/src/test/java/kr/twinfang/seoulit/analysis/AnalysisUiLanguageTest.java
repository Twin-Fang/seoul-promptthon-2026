package kr.twinfang.seoulit.analysis;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;

import kr.twinfang.seoulit.common.SeoulitException;
import kr.twinfang.seoulit.config.ExpansionPropertiesFixture;
import kr.twinfang.seoulit.extraction.PlaceExtractionService;
import kr.twinfang.seoulit.video.VideoTextCollector;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;

class AnalysisUiLanguageTest {

    private final AnalysisReuseService analysisReuseService = mock(AnalysisReuseService.class);
    private final AnalysisService analysisService = new AnalysisService(
            mock(VideoTextCollector.class), mock(PlaceExtractionService.class), mock(PlaceMatchingPipeline.class),
            mock(AnalysisResultStore.class), mock(AnalysisResponseAssembler.class),
            mock(SavedAnalysisResultService.class), ExpansionPropertiesFixture.create(), analysisReuseService);

    @Test
    void acceptsLanguageWithSpacesAndLowerCaseAsCanonicalCode() {
        analysisService.analyzeTravelerSubmission(new AnalysisRequest(null, "Gyeongbokgung", " zh-tw "));

        ArgumentCaptor<AnalysisCommand> command = ArgumentCaptor.forClass(AnalysisCommand.class);
        verify(analysisReuseService).reuseOrRun(command.capture(), eq(null), any());
        assertThat(command.getValue().uiLanguage()).isEqualTo("zh-TW");
    }

    @Test
    void rejectsUnsupportedLanguage() {
        assertThatThrownBy(() -> analysisService.analyzeTravelerSubmission(
                new AnalysisRequest(null, "Gyeongbokgung", "xx")))
                .isInstanceOf(SeoulitException.class)
                .hasMessageContaining("uiLanguage must be one of ko, en, ja, zh-CN, zh-TW, ru, es, fr, de");
    }
}
