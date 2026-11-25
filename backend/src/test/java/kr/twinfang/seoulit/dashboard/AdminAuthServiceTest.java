package kr.twinfang.seoulit.dashboard;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatCode;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import kr.twinfang.seoulit.common.ErrorCode;
import kr.twinfang.seoulit.common.SeoulitException;
import kr.twinfang.seoulit.config.SeoulitProperties;
import org.junit.jupiter.api.Test;

class AdminAuthServiceTest {

    @Test
    void staysOpenForLocalDemoWithoutPassword() {
        AdminAuthService adminAuthService = createService("", false);

        assertThat(adminAuthService.isPasswordRequired()).isFalse();
        assertThatCode(() -> adminAuthService.requireAuthorized(null)).doesNotThrowAnyException();
    }

    @Test
    void blocksDashboardWhenPasswordIsRequiredButMissing() {
        AdminAuthService adminAuthService = createService("", true);

        assertThat(adminAuthService.isPasswordRequired()).isTrue();
        assertThatThrownBy(() -> adminAuthService.requireAuthorized(null))
                .isInstanceOfSatisfying(SeoulitException.class, exception ->
                        assertThat(exception.getErrorCode()).isEqualTo(ErrorCode.ADMIN_PASSWORD_NOT_CONFIGURED));
        assertThatThrownBy(() -> adminAuthService.login("anything"))
                .isInstanceOfSatisfying(SeoulitException.class, exception ->
                        assertThat(exception.getErrorCode()).isEqualTo(ErrorCode.ADMIN_PASSWORD_NOT_CONFIGURED));
    }

    @Test
    void requiresTokenWhenPasswordIsConfigured() {
        AdminAuthService adminAuthService = createService("demo-password", true);

        String token = adminAuthService.login("demo-password");

        assertThatCode(() -> adminAuthService.requireAuthorized(token)).doesNotThrowAnyException();
        assertThatThrownBy(() -> adminAuthService.requireAuthorized(null))
                .isInstanceOfSatisfying(SeoulitException.class, exception ->
                        assertThat(exception.getErrorCode()).isEqualTo(ErrorCode.UNAUTHORIZED));
    }

    private AdminAuthService createService(String password, boolean isPasswordRequired) {
        return new AdminAuthService(new SeoulitProperties(
                null, null, null, null, new SeoulitProperties.Admin(password, isPasswordRequired), null, null));
    }
}
