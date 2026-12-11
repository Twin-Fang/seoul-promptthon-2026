package kr.twinfang.seoulit.admin;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import kr.twinfang.seoulit.common.ErrorCode;
import kr.twinfang.seoulit.common.SeoulitException;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpHeaders;
import org.springframework.stereotype.Component;
import org.springframework.web.cors.CorsUtils;
import org.springframework.web.servlet.HandlerInterceptor;

/**
 * 관리자 API 인증: Authorization: Bearer {세션 토큰}
 * 비밀번호 미설정이면 토큰과 관계없이 거부
 */
@Component
@RequiredArgsConstructor
public class AdminAccessInterceptor implements HandlerInterceptor {

    private static final String BEARER_PREFIX = "Bearer ";

    private final AdminProperties adminProperties;
    private final AdminSessionTokenService adminSessionTokenService;

    @Override
    public boolean preHandle(HttpServletRequest request, HttpServletResponse response, Object handler) {
        // 브라우저 사전 요청은 인증 헤더가 없음 (본 요청에서 검사)
        if (CorsUtils.isPreFlightRequest(request)) {
            return true;
        }
        String authorization = request.getHeader(HttpHeaders.AUTHORIZATION);
        boolean isAuthenticated = adminProperties.isConfigured()
                && authorization != null
                && authorization.startsWith(BEARER_PREFIX)
                && adminSessionTokenService.isValidToken(authorization.substring(BEARER_PREFIX.length()));
        if (!isAuthenticated) {
            throw new SeoulitException(ErrorCode.UNAUTHORIZED);
        }
        return true;
    }
}
