package kr.twinfang.seoulit.retention;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.time.Instant;
import kr.twinfang.seoulit.retention.RetentionCutoffCalculator.RetentionCutoff;
import org.junit.jupiter.api.Test;

class RetentionCutoffCalculatorTest {

    // 서울 시각 2026-11-25 04:30
    private static final Instant NOW = Instant.parse("2026-11-24T19:30:00Z");

    @Test
    void calculatesCutoffsFromRetentionPeriods() {
        RetentionCutoff retentionCutoff = RetentionCutoffCalculator.calculate(NOW, 90, 12);

        assertThat(retentionCutoff.analysisCutoff()).isEqualTo(Instant.parse("2026-08-26T19:30:00Z"));
        assertThat(retentionCutoff.orphanVideoCutoff()).isEqualTo(Instant.parse("2025-11-24T19:30:00Z"));
    }

    @Test
    void deletesOnlyRowsOlderThanCutoff() {
        RetentionCutoff retentionCutoff = RetentionCutoffCalculator.calculate(NOW, 90, 12);

        assertThat(retentionCutoff.isAnalysisExpired(Instant.parse("2026-08-26T19:29:59Z"))).isTrue();
        assertThat(retentionCutoff.isAnalysisExpired(Instant.parse("2026-08-26T19:30:00Z"))).isFalse();
        assertThat(retentionCutoff.isAnalysisExpired(Instant.parse("2026-11-01T00:00:00Z"))).isFalse();
        assertThat(retentionCutoff.isOrphanVideoExpired(Instant.parse("2025-11-24T19:29:59Z"))).isTrue();
        assertThat(retentionCutoff.isOrphanVideoExpired(Instant.parse("2026-01-01T00:00:00Z"))).isFalse();
    }

    @Test
    void rejectsNonPositivePeriods() {
        assertThatThrownBy(() -> RetentionCutoffCalculator.calculate(NOW, 0, 12))
                .isInstanceOf(IllegalArgumentException.class);
        assertThatThrownBy(() -> RetentionCutoffCalculator.calculate(NOW, 90, -1))
                .isInstanceOf(IllegalArgumentException.class);
    }
}
