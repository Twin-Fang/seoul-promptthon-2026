package kr.twinfang.seoulit.profile;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.util.Collections;
import java.util.List;
import kr.twinfang.seoulit.common.SeoulitException;
import org.junit.jupiter.api.Test;

class AnonymousProfileTest {

    private final AnonymousProfileService anonymousProfileService = new AnonymousProfileService(null, null);

    @Test
    void rejectsMissingConsentUnknownValueAndEmptyProfile() {
        for (AnonymousProfileRequest rejectedRequest : List.of(
                new AnonymousProfileRequest(false, "JP", null, null, null, null),
                new AnonymousProfileRequest(true, "name@example.com", null, null, null, null),
                new AnonymousProfileRequest(true, null, null, null, List.of("nope"), null),
                new AnonymousProfileRequest(true, null, null, null, List.of(), null))) {
            assertThatThrownBy(() -> anonymousProfileService.toAnonymousProfile(rejectedRequest))
                    .isInstanceOf(SeoulitException.class);
        }
    }

    @Test
    void hidesGroupsSmallerThanFive() {
        AnonymousProfile japanese = anonymousProfileService.toAnonymousProfile(
                new AnonymousProfileRequest(true, "JP", null, null, List.of("cafe", "cafe", "food"), null));
        AnonymousProfile american = anonymousProfileService.toAnonymousProfile(
                new AnonymousProfileRequest(true, "US", null, null, null, null));
        List<AnonymousProfile> profiles = new java.util.ArrayList<>(Collections.nCopies(5, japanese));
        profiles.addAll(Collections.nCopies(4, american));

        ProfileStatisticsResponse statistics = ProfileStatisticsCalculator.calculate(profiles);

        assertThat(statistics.totalCount()).isEqualTo(9);
        assertThat(statistics.groups())
                .extracting(ProfileStatisticsResponse.Group::value)
                .containsExactly("JP", "cafe", "food");
    }
}
