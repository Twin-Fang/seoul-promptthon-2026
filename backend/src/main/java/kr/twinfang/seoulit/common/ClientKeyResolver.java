package kr.twinfang.seoulit.common;

import jakarta.servlet.http.HttpServletRequest;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.HexFormat;
import java.util.regex.Pattern;

/**
 * 요청한 클라이언트 식별: 프록시를 거친 원래 주소 > SHA-256 해시 (IP 원문은 저장하지 않음)
 * 운영 경로: 브라우저 > DSM 역방향 프록시 > Next.js 컨테이너 > Spring (직전 주소는 항상 사설망)
 */
public final class ClientKeyResolver {

    private static final String FORWARDED_FOR_HEADER = "X-Forwarded-For";
    private static final String HASH_ALGORITHM = "SHA-256";
    // 사설망·루프백 (127/8, 10/8, 172.16/12, 192.168/16, IPv6 루프백·ULA)
    private static final Pattern PRIVATE_ADDRESS = Pattern.compile(
            "^(?:::ffff:)?(?:127\\.|10\\.|192\\.168\\.|172\\.(?:1[6-9]|2\\d|3[01])\\.).*|^(?:::1|0:0:0:0:0:0:0:1|f[cd].*:.*)$",
            Pattern.CASE_INSENSITIVE);

    private ClientKeyResolver() {
    }

    public static String toClientKey(HttpServletRequest request) {
        return hash(resolveClientAddress(request));
    }

    /**
     * 사설망 프록시를 거친 요청만 X-Forwarded-For 신뢰: 오른쪽부터 첫 공인 주소 (앞쪽에 끼워 넣은 위조 값 무시)
     */
    public static String resolveClientAddress(HttpServletRequest request) {
        String remoteAddress = request.getRemoteAddr();
        String forwardedFor = request.getHeader(FORWARDED_FOR_HEADER);
        if (!isPrivateAddress(remoteAddress) || forwardedFor == null || forwardedFor.isBlank()) {
            return remoteAddress;
        }
        String[] forwardedAddresses = forwardedFor.split(",");
        for (int index = forwardedAddresses.length - 1; index >= 0; index--) {
            String address = forwardedAddresses[index].strip();
            if (!address.isEmpty() && !isPrivateAddress(address)) {
                return address;
            }
        }
        // 전부 사설망 (같은 공유기 안 시연): 맨 앞 주소
        return forwardedAddresses[0].strip();
    }

    public static String hash(String text) {
        try {
            MessageDigest messageDigest = MessageDigest.getInstance(HASH_ALGORITHM);
            return HexFormat.of().formatHex(messageDigest.digest(text.getBytes(StandardCharsets.UTF_8)));
        } catch (NoSuchAlgorithmException exception) {
            throw new IllegalStateException("SHA-256 is not available", exception);
        }
    }

    private static boolean isPrivateAddress(String address) {
        return address != null && PRIVATE_ADDRESS.matcher(address).matches();
    }
}
