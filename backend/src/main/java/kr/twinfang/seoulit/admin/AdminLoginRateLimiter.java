package kr.twinfang.seoulit.admin;

import kr.twinfang.seoulit.common.RequestRateLimiter;
import org.springframework.stereotype.Component;

/**
 * 로그인 시도 제한: IP 해시당 분당 5회 (분석 요청 제한과 기록을 따로 관리)
 */
@Component
public class AdminLoginRateLimiter extends RequestRateLimiter {
}
