package kr.twinfang.seoulit.feedback;

import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.RETURNS_DEEP_STUBS;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.util.Optional;
import kr.twinfang.seoulit.analysis.PlaceMention;
import kr.twinfang.seoulit.analysis.PlaceMentionRepository;
import kr.twinfang.seoulit.common.SeoulitException;
import org.junit.jupiter.api.Test;

class PlaceFeedbackServiceTest {

    private final PlaceMentionRepository placeMentionRepository = mock(PlaceMentionRepository.class);
    private final PlaceFeedbackRepository placeFeedbackRepository = mock(PlaceFeedbackRepository.class);
    private final PlaceFeedbackService service =
            new PlaceFeedbackService(placeMentionRepository, placeFeedbackRepository);

    private void givenMentionOfShare(String shareId) {
        PlaceMention mention = mock(PlaceMention.class, RETURNS_DEEP_STUBS);
        when(mention.getAnalysis().getShareId()).thenReturn(shareId);
        when(placeMentionRepository.findById(1L)).thenReturn(Optional.of(mention));
    }

    @Test
    void savesFeedbackForMentionOfSharedAnalysis() {
        givenMentionOfShare("share-a");

        service.save("share-a", 1L, false);

        verify(placeFeedbackRepository).save(any(PlaceFeedback.class));
    }

    @Test
    void rejectsMentionOfAnotherAnalysis() {
        givenMentionOfShare("share-b");

        assertThatThrownBy(() -> service.save("share-a", 1L, true)).isInstanceOf(SeoulitException.class);
        verify(placeFeedbackRepository, never()).save(any());
    }
}
