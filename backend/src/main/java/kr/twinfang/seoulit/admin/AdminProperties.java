package kr.twinfang.seoulit.admin;

import org.springframework.boot.context.properties.ConfigurationProperties;

/**
 * 관리자 계정 설정: `seoulit.admin.*` > 환경변수 ADMIN_USERNAME, ADMIN_PASSWORD
 * 비밀번호는 기본값 없음 (비어 있으면 로그인과 관리자 API 전부 거부)
 */
@ConfigurationProperties(prefix = "seoulit.admin")
public record AdminProperties(String username, String password) {

    // ADMIN_USERNAME 미설정·빈 값일 때의 아이디
    private static final String DEFAULT_USERNAME = "admin";

    public AdminProperties {
        username = username == null || username.isBlank() ? DEFAULT_USERNAME : username.trim();
        password = password == null ? "" : password;
    }

    public boolean isConfigured() {
        return !password.isBlank();
    }

    // 비밀번호가 문자열 출력에 섞이지 않게 함
    @Override
    public String toString() {
        return "AdminProperties[isConfigured=" + isConfigured() + "]";
    }
}
